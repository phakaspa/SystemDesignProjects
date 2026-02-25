# Skip List & Concurrency Deep Dive

## Skip List — How It Works

A skip list is a sorted linked list with multiple "express lanes" stacked on top.

- **Level 0 (bottom)**: Every element — the local train
- **Higher levels**: Progressively skip more elements — express trains
- Elements are promoted to higher levels randomly (coin flip: 50% chance per level)

```
Level 3:  1 --------------------------> 9
Level 2:  1 --------> 4 --------------> 9
Level 1:  1 ----> 3 -> 4 ----> 6 -----> 9
Level 0:  1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 9
```

**Search**: Start top-left, go right until you'd overshoot, drop down, repeat.
**Time complexity**: O(log n) average for search, insert, delete.
**Simpler to implement** than balanced trees (AVL, red-black).

## Java Equivalents

- `ConcurrentSkipListMap` — sorted, thread-safe map
- `ConcurrentSkipListSet` — sorted, thread-safe set

| Need                     | Use                        |
|--------------------------|----------------------------|
| Sorted + concurrent      | `ConcurrentSkipListMap`    |
| Sorted + single-threaded | `TreeMap`                  |
| Unsorted + concurrent    | `ConcurrentHashMap`        |
| Unsorted + single-threaded | `HashMap`                |

### Practical Use Cases
1. Leaderboards / rankings
2. Time-series data with range queries (`subMap()`, `headMap()`, `tailMap()`)
3. Rate limiters (sorted by expiry, concurrent access)
4. Priority task scheduling
5. In-memory caches with ordering
6. Range-based lookups (`floor()`, `ceiling()`, `higher()`, `lower()`)

## Why Skip List Over Red-Black Tree for Concurrency

### Red-Black Tree Insert — Unpredictable Blast Radius
- Insert can trigger recoloring + rotations that **cascade up to the root**
- A rotation touches parent, child, and grandparent pointers — 3+ nodes atomically
- You can't know ahead of time how many nodes you'll need exclusive access to
- Two threads rotating near each other fight over shared pointers

### Skip List Insert — Predictable, Local Changes
- At each level, you only splice into a single linked list
- Update predecessor's `next` pointer and set new node's `next` — that's it
- No cascading, no restructuring distant nodes
- Inserting node 4 between 3 and 5 **doesn't touch node 1 or node 7**

**Key insight**: Predictability is what makes lock-free possible. You can't do lock-free if you don't know what you're going to touch.

## Compare-And-Swap (CAS) — How Concurrent Skip Lists Work

CAS = `compareAndSwap(pointer, expectedValue, newValue)` — a single CPU instruction.
"If this pointer currently holds `expectedValue`, atomically set it to `newValue`. Otherwise do nothing."

### Example: Two Threads Inserting at Same Predecessor

Starting state: `... → 3 → 7 → ...`
Thread A inserts 4, Thread B inserts 5. Both target node 3.

1. **Both read**: `3.next == 7`
2. **Thread A CAS**: `CAS(3.next, expected=7, new=4)` → succeeds. State: `3 → 4 → 7`
3. **Thread B CAS**: `CAS(3.next, expected=7, new=5)` → **fails** (3.next is now 4, not 7)
4. **Thread B retries**: re-scans, finds `4 → 7`, does `CAS(4.next, expected=7, new=5)` → succeeds
5. **Final state**: `3 → 4 → 5 → 7` ✓

Properties:
- **No thread ever blocks** — failed CAS = retry, not wait
- **No corruption** — CAS is atomic at hardware level
- **Lock-freedom** — if your CAS fails, someone else succeeded, system always progresses

### Java's Atomic Classes (built on CAS)

| Class                     | What it CAS-es              |
|---------------------------|-----------------------------|
| `AtomicInteger`           | an `int` value              |
| `AtomicLong`              | a `long` value              |
| `AtomicReference<T>`      | an object pointer           |
| `AtomicBoolean`           | a `boolean` flag            |
| `AtomicStampedReference`  | pointer + version (ABA fix) |

Maps to CPU instructions: `CMPXCHG` (x86), `LL/SC` (ARM).

## Concurrency Strategies — Full Spectrum (Lightest to Heaviest)

1. **CAS / Atomic ops** — hardware-level, no locks, retry on conflict
2. **Volatile / Memory barriers** — visibility only, no atomicity for compound ops
3. **Spin locks** — acquire lock but busy-wait instead of sleeping
4. **Optimistic locking (versioning)** — read + version, check version at commit, retry on mismatch
5. **ReadWriteLock** — multiple concurrent readers, exclusive writers
6. **Synchronized / Mutex** — one thread at a time, others sleep
7. **StampedLock** — optimistic reads with pessimistic fallback

| Scenario                              | Best choice                  |
|---------------------------------------|------------------------------|
| Single counter/flag                   | CAS (`Atomic*`)              |
| Simple visibility                     | `volatile`                   |
| Very short critical section           | Spin lock                    |
| Read-heavy, rare writes (DB)         | Optimistic locking           |
| Read-heavy, rare writes (in-memory)  | `ReadWriteLock`/`StampedLock`|
| General purpose, simplicity           | `synchronized`               |
| Sorted concurrent collection          | CAS on skip list             |

## The Two Mental Models Across All Layers

### Optimistic = "Assume no conflict, check at the end"
```
1. Read current state
2. Do your work
3. Check: "did anyone change it?"  → Yes: retry, No: commit
```

| DB level              | Java level | Hardware level   |
|-----------------------|------------|------------------|
| Version column + retry | —          | CAS instruction  |

### Pessimistic = "Assume conflict, block everyone first"
```
1. Acquire exclusive access
2. Do your work
3. Release access
```

| DB level              | Java level              | Hardware level |
|-----------------------|-------------------------|----------------|
| `SELECT FOR UPDATE`   | `synchronized` / `Lock` | Spin lock      |

Same two philosophies, showing up at every layer of the stack.
