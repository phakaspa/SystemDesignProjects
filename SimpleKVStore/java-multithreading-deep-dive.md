# Java/Kotlin Multithreading — Deep Dive

A comprehensive guide covering all core multithreading concepts in Java and Kotlin with examples.

---

## Table of Contents

1. [Core Concepts Overview](#1-core-concepts-overview)
2. [Thread Creation](#2-thread-creation)
3. [Synchronization Primitives](#3-synchronization-primitives)
4. [Atomic Classes (Lock-Free)](#4-atomic-classes-lock-free)
5. [volatile Keyword](#5-volatile-keyword)
6. [Thread Pools & Executors](#6-thread-pools--executors)
7. [Concurrent Collections](#7-concurrent-collections)
8. [Coordination Utilities](#8-coordination-utilities)
9. [CompletableFuture (Async Pipelines)](#9-completablefuture-async-pipelines)
10. [Kotlin Coroutines](#10-kotlin-coroutines)
11. [Knowing When a Thread Is Done](#11-knowing-when-a-thread-is-done)
12. [Exception Handling in Threads](#12-exception-handling-in-threads)
13. [Partial Failures](#13-partial-failures)
14. [Structured Concurrency](#14-structured-concurrency)
15. [Java Memory Model (JMM)](#15-java-memory-model-jmm)
16. [ThreadLocal & Scoped Values](#16-threadlocal--scoped-values)
17. [Thread Interruption](#17-thread-interruption)
18. [Fork/Join Framework](#18-forkjoin-framework)
19. [Parallel Streams](#19-parallel-streams)
20. [StampedLock](#20-stampedlock)
21. [Thread Safety Patterns](#21-thread-safety-patterns)
22. [Deadlock Prevention](#22-deadlock-prevention)
23. [Virtual Threads (Java 21+)](#23-virtual-threads-java-21)
24. [Reactive Streams / Flow API](#24-reactive-streams--flow-api)
25. [wait/notify — Spurious Wakeups & the while Loop](#25-waitnotify--spurious-wakeups--the-while-loop)
26. [Concept Map](#26-concept-map)

---

## 1. Core Concepts Overview

### Fundamentals
- **Thread** — the smallest unit of execution within a process
- **Process vs Thread** — processes have separate memory spaces; threads share the same memory within a process
- **Concurrency vs Parallelism** — concurrency is managing multiple tasks (interleaving), parallelism is executing them simultaneously on multiple cores

### Thread Lifecycle
- States: New → Runnable → Running → Blocked/Waiting → Terminated
- Thread creation (extending Thread class, implementing Runnable/Callable, thread pools)
- Daemon vs User threads

### Common Problems
- **Deadlock** — two+ threads each waiting for a lock the other holds
- **Livelock** — threads keep changing state in response to each other without making progress
- **Starvation** — a thread never gets access to a resource
- **Priority inversion** — low-priority thread holds a lock needed by a high-priority thread

---

## 2. Thread Creation

### Java — 3 ways

```java
// 1. Extend Thread
class MyThread extends Thread {
    public void run() { System.out.println("Running"); }
}

// 2. Implement Runnable
Runnable task = () -> System.out.println("Running");
new Thread(task).start();

// 3. Implement Callable (returns a result)
Callable<Integer> callable = () -> 42;
Future<Integer> future = Executors.newSingleThreadExecutor().submit(callable);
```

### Kotlin — coroutines are preferred, but threads still work

```kotlin
// Thread
thread { println("Running") }

// Coroutine (lightweight)
launch { println("Running") }
```

---

## 3. Synchronization Primitives

### synchronized (intrinsic lock / monitor)

```java
class Counter {
    private int count = 0;

    synchronized void increment() { count++; }       // method-level

    void decrement() {
        synchronized (this) { count--; }              // block-level
    }
}
```

Kotlin equivalent:

```kotlin
class Counter {
    private var count = 0
    private val lock = Any()

    fun increment() = synchronized(lock) { count++ }
}
```

### ReentrantLock — more flexible than synchronized

```java
class Counter {
    private final ReentrantLock lock = new ReentrantLock();
    private int count = 0;

    void increment() {
        lock.lock();
        try { count++; }
        finally { lock.unlock(); }
    }

    // tryLock — non-blocking attempt
    boolean tryIncrement() {
        if (lock.tryLock()) {
            try { count++; return true; }
            finally { lock.unlock(); }
        }
        return false;
    }
}
```

### ReadWriteLock — multiple readers, single writer

```java
ReadWriteLock rwLock = new ReentrantReadWriteLock();

// Multiple threads can read simultaneously
rwLock.readLock().lock();
try { /* read */ }
finally { rwLock.readLock().unlock(); }

// Only one thread can write
rwLock.writeLock().lock();
try { /* write */ }
finally { rwLock.writeLock().unlock(); }
```

---

## 4. Atomic Classes (Lock-Free)

```java
AtomicInteger count = new AtomicInteger(0);
count.incrementAndGet();          // thread-safe, no lock
count.compareAndSet(1, 2);        // CAS operation

AtomicReference<String> ref = new AtomicReference<>("initial");
ref.compareAndSet("initial", "updated");

// LongAdder — better than AtomicLong under high contention
LongAdder adder = new LongAdder();
adder.increment();                // striped, faster under contention
adder.sum();
```

---

## 5. volatile Keyword

```java
class Flag {
    // Guarantees visibility across threads, but NOT atomicity
    private volatile boolean running = true;

    void stop() { running = false; }     // visible to other threads immediately

    void run() {
        while (running) { /* work */ }   // sees the updated value
    }
}
```

Use `volatile` when: one thread writes, others read. Don't use for compound operations like `count++`.

---

## 6. Thread Pools & Executors

```java
// Fixed pool — bounded threads
ExecutorService fixed = Executors.newFixedThreadPool(4);

// Cached pool — grows as needed, reuses idle threads
ExecutorService cached = Executors.newCachedThreadPool();

// Scheduled — delayed/periodic tasks
ScheduledExecutorService scheduled = Executors.newScheduledThreadPool(2);
scheduled.scheduleAtFixedRate(() -> poll(), 0, 5, TimeUnit.SECONDS);

// Virtual threads (Java 21+) — lightweight, millions possible
ExecutorService virtual = Executors.newVirtualThreadPerTaskExecutor();

// Custom ThreadPoolExecutor for fine control
ThreadPoolExecutor custom = new ThreadPoolExecutor(
    2, 10,                          // core, max threads
    60L, TimeUnit.SECONDS,          // idle timeout
    new LinkedBlockingQueue<>(100), // work queue
    new ThreadPoolExecutor.CallerRunsPolicy()  // rejection policy
);
```

---

## 7. Concurrent Collections

```java
ConcurrentHashMap<String, Integer> map = new ConcurrentHashMap<>();
map.computeIfAbsent("key", k -> 1);    // atomic compute

CopyOnWriteArrayList<String> list = new CopyOnWriteArrayList<>();  // read-heavy

BlockingQueue<Task> queue = new LinkedBlockingQueue<>(100);
queue.put(task);       // blocks if full
queue.take();          // blocks if empty

ConcurrentLinkedQueue<Task> lockFree = new ConcurrentLinkedQueue<>();  // non-blocking
```

---

## 8. Coordination Utilities

```java
// CountDownLatch — wait for N events
CountDownLatch latch = new CountDownLatch(3);
latch.countDown();    // called by each worker
latch.await();        // blocks until count reaches 0

// CyclicBarrier — N threads wait for each other, reusable
CyclicBarrier barrier = new CyclicBarrier(3, () -> System.out.println("All arrived"));
barrier.await();      // each thread calls this

// Semaphore — limit concurrent access
Semaphore sem = new Semaphore(3);  // 3 permits
sem.acquire();
try { /* access resource */ }
finally { sem.release(); }

// Phaser — flexible, reusable barrier (replaces both above)
Phaser phaser = new Phaser(3);
phaser.arriveAndAwaitAdvance();
```

---

## 9. CompletableFuture (Async Pipelines)

```java
CompletableFuture.supplyAsync(() -> fetchUser(id))
    .thenApply(user -> enrichProfile(user))
    .thenAccept(profile -> save(profile))
    .exceptionally(ex -> { log.error("Failed", ex); return null; });

// Combine multiple futures
CompletableFuture<String> f1 = CompletableFuture.supplyAsync(() -> "Hello");
CompletableFuture<String> f2 = CompletableFuture.supplyAsync(() -> "World");
f1.thenCombine(f2, (a, b) -> a + " " + b);

// Wait for all / any
CompletableFuture.allOf(f1, f2).join();
CompletableFuture.anyOf(f1, f2).join();
```

---

## 10. Kotlin Coroutines

```kotlin
// Structured concurrency
coroutineScope {
    val user = async { fetchUser(id) }        // concurrent
    val orders = async { fetchOrders(id) }    // concurrent
    process(user.await(), orders.await())      // wait for both
}

// Dispatchers
Dispatchers.Default    // CPU-bound (thread pool = core count)
Dispatchers.IO         // blocking I/O (expandable pool)
Dispatchers.Main       // UI thread (Android)

// Flow — reactive streams
fun events(): Flow<Event> = flow {
    while (true) {
        emit(pollEvent())
        delay(1000)
    }
}

// Mutex (coroutine-safe)
val mutex = Mutex()
mutex.withLock { sharedState++ }

// Channels — coroutine communication
val channel = Channel<Int>(capacity = 10)
launch { channel.send(42) }
launch { println(channel.receive()) }
```

---

## 11. Knowing When a Thread Is Done

### Direct Thread — `join()`

```java
Thread t = new Thread(() -> doWork());
t.start();
t.join();          // blocks until t finishes
t.isAlive();       // false after completion
```

### ExecutorService — `Future`

```java
ExecutorService executor = Executors.newFixedThreadPool(4);
Future<String> future = executor.submit(() -> fetchData());

future.isDone();          // non-blocking check
String result = future.get();            // blocks until done
String result = future.get(5, TimeUnit.SECONDS);  // blocks with timeout
```

### CompletableFuture — callbacks (non-blocking)

```java
CompletableFuture.supplyAsync(() -> fetchData())
    .thenAccept(result -> handleResult(result))    // runs when done
    .exceptionally(ex -> { handleError(ex); return null; });
```

### CountDownLatch — wait for N tasks

```java
CountDownLatch latch = new CountDownLatch(3);

for (int i = 0; i < 3; i++) {
    executor.submit(() -> {
        try { doWork(); }
        finally { latch.countDown(); }
    });
}

latch.await();  // blocks until all 3 call countDown()
```

---

## 12. Exception Handling in Threads

**Key insight: exceptions in child threads don't propagate to the parent thread.** They silently die unless you handle them.

### Raw Threads — exceptions are swallowed

```java
Thread t = new Thread(() -> {
    throw new RuntimeException("boom");
});
t.start();
// Parent thread has NO idea this failed
```

**Fix — UncaughtExceptionHandler:**

```java
Thread t = new Thread(() -> { throw new RuntimeException("boom"); });

t.setUncaughtExceptionHandler((thread, ex) -> {
    System.err.println(thread.getName() + " failed: " + ex.getMessage());
});

t.start();

// Global default for ALL threads:
Thread.setDefaultUncaughtExceptionHandler((thread, ex) -> {
    log.error("Unhandled exception in {}", thread.getName(), ex);
});
```

### Future — exception is captured, rethrown on `get()`

```java
Future<String> future = executor.submit(() -> {
    throw new RuntimeException("boom");
});

try {
    future.get();  // blocks, then throws ExecutionException
} catch (ExecutionException e) {
    Throwable actual = e.getCause();  // the original RuntimeException
    System.err.println("Task failed: " + actual.getMessage());
}
```

Key: the exception is **deferred** — it only surfaces when you call `get()`. If you never call `get()`, you never know it failed.

### CompletableFuture — most flexible

```java
CompletableFuture.supplyAsync(() -> riskyOperation())
    .thenApply(result -> transform(result))
    .exceptionally(ex -> {
        log.error("Failed", ex);
        return fallbackValue;
    });

// handle both success and failure:
.handle((result, ex) -> {
    if (ex != null) return fallbackValue;
    return transform(result);
});

// whenComplete — observe but don't transform
.whenComplete((result, ex) -> {
    if (ex != null) log.error("Failed", ex);
    else log.info("Got: {}", result);
});
```

---

## 13. Partial Failures

When you run N tasks and some succeed, some fail.

### Pattern 1: Collect results individually

```java
List<Future<String>> futures = tasks.stream()
    .map(task -> executor.submit(task))
    .toList();

List<String> successes = new ArrayList<>();
List<Throwable> failures = new ArrayList<>();

for (Future<String> f : futures) {
    try {
        successes.add(f.get());
    } catch (ExecutionException e) {
        failures.add(e.getCause());
    }
}

if (!failures.isEmpty()) {
    log.warn("{}/{} tasks failed", failures.size(), futures.size());
}
```

### Pattern 2: CompletableFuture — allOf doesn't short-circuit

```java
List<CompletableFuture<String>> futures = tasks.stream()
    .map(task -> CompletableFuture.supplyAsync(task)
        .exceptionally(ex -> {
            log.error("Task failed", ex);
            return null;  // null = failed marker
        }))
    .toList();

CompletableFuture.allOf(futures.toArray(new CompletableFuture[0]))
    .thenAccept(v -> {
        List<String> results = futures.stream()
            .map(CompletableFuture::join)
            .filter(Objects::nonNull)
            .toList();

        log.info("{}/{} succeeded", results.size(), futures.size());
    });
```

### Pattern 3: Result wrapper (cleanest approach)

```java
sealed interface TaskResult<T> {
    record Success<T>(T value) implements TaskResult<T> {}
    record Failure<T>(Throwable error) implements TaskResult<T> {}
}

List<CompletableFuture<TaskResult<String>>> futures = tasks.stream()
    .map(task -> CompletableFuture.supplyAsync(task)
        .<TaskResult<String>>thenApply(TaskResult.Success::new)
        .exceptionally(TaskResult.Failure::new))
    .toList();

CompletableFuture.allOf(futures.toArray(new CompletableFuture[0]))
    .thenAccept(v -> {
        var results = futures.stream().map(CompletableFuture::join).toList();

        var successes = results.stream()
            .filter(r -> r instanceof TaskResult.Success).toList();
        var failures = results.stream()
            .filter(r -> r instanceof TaskResult.Failure).toList();
    });
```

### Pattern 4: invokeAll — built-in bulk execution

```java
List<Callable<String>> callables = List.of(
    () -> fetchFromServiceA(),
    () -> fetchFromServiceB(),
    () -> fetchFromServiceC()
);

List<Future<String>> futures = executor.invokeAll(callables, 10, TimeUnit.SECONDS);

for (Future<String> f : futures) {
    if (f.isCancelled()) {
        // timed out
    } else {
        try { f.get(); }
        catch (ExecutionException e) { /* this one failed */ }
    }
}
```

### Pattern 5: Java 21+ Structured Concurrency (Preview)

```java
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    Subtask<String> user = scope.fork(() -> fetchUser(id));
    Subtask<String> order = scope.fork(() -> fetchOrder(id));

    scope.join();
    scope.throwIfFailed();

    process(user.get(), order.get());
}
// If ANY task fails, all others are cancelled automatically
```

### Kotlin — Structured Exception Handling

```kotlin
// If ANY child fails, ALL siblings are cancelled
coroutineScope {
    val a = async { fetchA() }
    val b = async { fetchB() }
    process(a.await(), b.await())
}

// supervisorScope — failures don't cancel siblings
supervisorScope {
    val a = async { fetchA() }
    val b = async { fetchB() }

    val resultA = runCatching { a.await() }
    val resultB = runCatching { b.await() }
}
```

---

## 14. Structured Concurrency

Structured Concurrency is a paradigm where **the lifetime of concurrent tasks is bound to a lexical scope** — just like how structured programming bound control flow to blocks.

### The Problem It Solves

Without structured concurrency, threads are "fire and forget":

```java
// Unstructured — who owns these threads? Who cleans them up?
executor.submit(() -> fetchUser(id));
executor.submit(() -> fetchOrders(id));
// What if we return early? What if one fails?
// The other keeps running. Resources leak. Errors are lost.
```

**Structured concurrency says:** if you start concurrent work inside a scope, ALL of it must finish before the scope exits.

```
┌─── scope ──────────────────────┐
│                                │
│   fork──► task A               │
│   fork──► task B               │
│   fork──► task C               │
│                                │
│   ← all must complete here ──► │
└────────────────────────────────┘
   nothing leaks out
```

### Java 21+ StructuredTaskScope (Preview)

#### Basic Usage

```java
try (var scope = new StructuredTaskScope<String>()) {
    Subtask<String> user  = scope.fork(() -> fetchUser(id));
    Subtask<String> order = scope.fork(() -> fetchOrder(id));

    scope.join();  // blocks until ALL subtasks complete

    String u = user.get();
    String o = order.get();
    return new Response(u, o);
}
// scope.close() is called automatically (AutoCloseable)
```

Key properties:
- `fork()` starts a virtual thread for each task
- `join()` waits for all forked tasks
- `close()` cancels any still-running tasks if you exit early
- The try-with-resources block is the **lifetime boundary**

#### ShutdownOnFailure — fail fast

```java
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    Subtask<String> user  = scope.fork(() -> fetchUser(id));
    Subtask<String> order = scope.fork(() -> fetchOrder(id));

    scope.join();
    scope.throwIfFailed();

    return new Response(user.get(), order.get());
}
```

What happens when `fetchUser` throws:
1. The exception is captured
2. `fetchOrder` is **interrupted/cancelled**
3. `join()` returns
4. `throwIfFailed()` throws the original exception
5. `close()` cleans up everything

#### ShutdownOnSuccess — first wins

```java
try (var scope = new StructuredTaskScope.ShutdownOnSuccess<String>()) {
    scope.fork(() -> fetchFromPrimary());
    scope.fork(() -> fetchFromCache());
    scope.fork(() -> fetchFromBackup());

    scope.join();

    String fastest = scope.result();  // first successful result
}
```

#### Custom Policies

```java
class QuorumScope<T> extends StructuredTaskScope<T> {
    private final int quorum;
    private final List<T> results = new CopyOnWriteArrayList<>();

    QuorumScope(int quorum) { this.quorum = quorum; }

    @Override
    protected void handleComplete(Subtask<? extends T> subtask) {
        if (subtask.state() == Subtask.State.SUCCESS) {
            results.add(subtask.get());
            if (results.size() >= quorum) {
                shutdown();
            }
        }
    }

    public List<T> results() { return List.copyOf(results); }
}

try (var scope = new QuorumScope<String>(2)) {
    scope.fork(() -> callNodeA());
    scope.fork(() -> callNodeB());
    scope.fork(() -> callNodeC());

    scope.join();
    List<String> results = scope.results();  // at least 2
}
```

#### Nesting — The Real Power

```java
Response handleRequest(Request req) throws Exception {
    try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {

        Subtask<User> user = scope.fork(() -> {
            try (var inner = new StructuredTaskScope.ShutdownOnFailure()) {
                var profile = inner.fork(() -> fetchProfile(req.userId()));
                var prefs   = inner.fork(() -> fetchPreferences(req.userId()));
                inner.join();
                inner.throwIfFailed();
                return new User(profile.get(), prefs.get());
            }
        });

        Subtask<List<Order>> orders = scope.fork(() -> fetchOrders(req.userId()));

        scope.join();
        scope.throwIfFailed();
        return new Response(user.get(), orders.get());
    }
}
```

This creates a tree of tasks:

```
handleRequest
├── user
│   ├── profile
│   └── preferences
└── orders
```

If `profile` fails → `preferences` is cancelled → `user` fails → `orders` is cancelled → `handleRequest` throws. Clean, predictable, no leaks.

### Comparison: Java vs Kotlin

| Java Structured Concurrency | Kotlin Coroutines |
|---|---|
| `StructuredTaskScope` | `coroutineScope` |
| `ShutdownOnFailure` | `coroutineScope` (default behavior) |
| `ShutdownOnSuccess` | `select` with `async` |
| `scope.fork()` | `launch` / `async` |
| `scope.join()` | implicit at end of `coroutineScope` |
| Custom `StructuredTaskScope` | `supervisorScope` + custom logic |

### Why It Matters

| Unstructured | Structured |
|---|---|
| Tasks outlive their creator | Tasks are bounded to a scope |
| Errors silently lost | Errors propagate predictably |
| Manual cancellation | Automatic cancellation on failure |
| Thread leaks possible | Impossible to leak |
| Hard to reason about | Reads like sequential code |
| Debugging: "where did this thread come from?" | Thread dump shows parent-child tree |

---

## 15. Java Memory Model (JMM)

The JMM defines **when changes made by one thread become visible to another**.

### The problem

```java
// Thread 1
x = 42;
ready = true;

// Thread 2
if (ready) {
    System.out.println(x);  // Could print 0! Not guaranteed to see 42
}
```

Why? Two reasons:
- **Compiler reordering** — the compiler may swap the order of `x = 42` and `ready = true`
- **CPU cache** — Thread 2 may see a stale cached value of `x`

### Happens-before relationships

| Action A | Happens-before Action B |
|---|---|
| `synchronized(lock)` unlock | Next `synchronized(lock)` lock |
| `volatile` write | Next `volatile` read of same variable |
| `thread.start()` | First action in that thread |
| Last action in thread | `thread.join()` returns |
| `executor.submit(task)` | First action in task |
| `future.get()` returns | After task completes |

```java
// Safe because volatile establishes happens-before
volatile boolean ready;
int x;

// Thread 1
x = 42;          // (1)
ready = true;    // (2) volatile write

// Thread 2
if (ready) {     // (3) volatile read — sees (2), so also sees (1)
    print(x);    // guaranteed to print 42
}
```

---

## 16. ThreadLocal & Scoped Values

### ThreadLocal

```java
ThreadLocal<SimpleDateFormat> dateFormat =
    ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));

String formatted = dateFormat.get().format(new Date());

// IMPORTANT: clean up in thread pools to prevent memory leaks
dateFormat.remove();
```

### InheritableThreadLocal

```java
InheritableThreadLocal<String> context = new InheritableThreadLocal<>();
context.set("request-123");

new Thread(() -> {
    context.get();  // "request-123" — inherited from parent
}).start();
```

### Scoped Values (Java 21+, preview) — replacement for ThreadLocal

```java
static final ScopedValue<String> USER = ScopedValue.newInstance();

ScopedValue.where(USER, "alice").run(() -> {
    handleRequest();  // USER.get() returns "alice"
    // Automatically cleaned up when scope exits
    // Works correctly with virtual threads
});
```

---

## 17. Thread Interruption

The cooperative cancellation mechanism in Java:

```java
Thread worker = new Thread(() -> {
    while (!Thread.currentThread().isInterrupted()) {
        doWork();
    }
});

worker.start();
worker.interrupt();  // sets the interrupt flag
```

**Critical rules:**

```java
try {
    Thread.sleep(1000);
    queue.take();
    lock.lockInterruptibly();
} catch (InterruptedException e) {
    // WRONG — swallowing it silently

    // RIGHT — restore the flag so callers know
    Thread.currentThread().interrupt();
    return;
}
```

---

## 18. Fork/Join Framework

Divide-and-conquer parallelism for CPU-bound work:

```java
class SumTask extends RecursiveTask<Long> {
    private final long[] array;
    private final int start, end;
    private static final int THRESHOLD = 10_000;

    protected Long compute() {
        if (end - start <= THRESHOLD) {
            long sum = 0;
            for (int i = start; i < end; i++) sum += array[i];
            return sum;
        }

        int mid = (start + end) / 2;
        SumTask left  = new SumTask(array, start, mid);
        SumTask right = new SumTask(array, mid, end);

        left.fork();              // submit left to pool
        long rightResult = right.compute();  // compute right in current thread
        long leftResult  = left.join();      // wait for left

        return leftResult + rightResult;
    }
}

ForkJoinPool pool = ForkJoinPool.commonPool();
long total = pool.invoke(new SumTask(array, 0, array.length));
```

**Work stealing** — idle threads steal tasks from busy threads' queues.

---

## 19. Parallel Streams

Built on Fork/Join under the hood:

```java
long sum = list.parallelStream()
    .filter(n -> n > 0)
    .mapToLong(n -> n)
    .sum();
```

**Pitfalls:**

```java
// BAD — shared mutable state
List<Integer> results = new ArrayList<>();  // NOT thread-safe
list.parallelStream().forEach(results::add);  // race condition

// GOOD — use collectors
List<Integer> results = list.parallelStream()
    .filter(n -> n > 0)
    .collect(Collectors.toList());

// BAD — blocking operations in parallel stream (blocks common ForkJoinPool)
list.parallelStream().map(id -> httpClient.fetch(id));

// FIX — use custom pool
ForkJoinPool custom = new ForkJoinPool(10);
custom.submit(() ->
    list.parallelStream().map(id -> httpClient.fetch(id)).toList()
).get();
```

---

## 20. StampedLock

More performant than ReadWriteLock — supports **optimistic reads**:

```java
StampedLock lock = new StampedLock();

// Optimistic read — no locking, just validation
long stamp = lock.tryOptimisticRead();
double x = this.x, y = this.y;
if (!lock.validate(stamp)) {          // check if a write happened
    stamp = lock.readLock();          // fall back to real read lock
    try { x = this.x; y = this.y; }
    finally { lock.unlockRead(stamp); }
}

// Write lock
long stamp = lock.writeLock();
try { this.x = newX; this.y = newY; }
finally { lock.unlockWrite(stamp); }
```

Use when: reads vastly outnumber writes and you need maximum read throughput.

---

## 21. Thread Safety Patterns

### Immutability — the simplest solution

```java
record Point(int x, int y) {}  // no setters, final fields

List<String> safe = List.of("a", "b", "c");
Map<String, Integer> safeMap = Map.of("key", 1);
```

### Confinement — don't share at all

```java
// Stack confinement — local variables are thread-safe by definition
void process() {
    List<String> local = new ArrayList<>();  // only this thread sees it
    local.add("safe");
}
```

### Safe publication

```java
// UNSAFE publication
public Holder holder;
holder = new Holder(42);  // another thread might see partially constructed Holder

// SAFE publication options:
private volatile Holder holder;                              // 1. volatile
private final AtomicReference<Holder> holder = new AtomicReference<>();  // 2. AtomicReference
// 3. final field (guaranteed safe after constructor completes)
// 4. synchronized block
```

---

## 22. Deadlock Prevention

**Four conditions for deadlock (ALL must be true):**
1. Mutual exclusion
2. Hold and wait
3. No preemption
4. Circular wait

**Break any one to prevent deadlock:**

```java
// DEADLOCK — circular wait
// Thread 1: lock(A) → lock(B)
// Thread 2: lock(B) → lock(A)

// FIX 1: Consistent lock ordering — always acquire A before B
synchronized(lockA) {
    synchronized(lockB) { /* work */ }
}

// FIX 2: tryLock with timeout
if (lockA.tryLock(1, TimeUnit.SECONDS)) {
    try {
        if (lockB.tryLock(1, TimeUnit.SECONDS)) {
            try { /* work */ }
            finally { lockB.unlock(); }
        }
    } finally { lockA.unlock(); }
}
```

**Detect deadlocks at runtime:**

```java
ThreadMXBean bean = ManagementFactory.getThreadMXBean();
long[] deadlocked = bean.findDeadlockedThreads();
if (deadlocked != null) {
    ThreadInfo[] infos = bean.getThreadInfo(deadlocked, true, true);
    for (ThreadInfo info : infos) {
        System.err.println(info);
    }
}
```

---

## 23. Virtual Threads (Java 21+)

```java
// Platform thread — 1:1 with OS thread, ~1MB stack each
Thread.ofPlatform().start(() -> doWork());

// Virtual thread — lightweight, millions possible
Thread.ofVirtual().start(() -> doWork());

// Simplest usage
Thread.startVirtualThread(() -> doWork());

// With executor
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 1_000_000; i++) {
        executor.submit(() -> {
            Thread.sleep(Duration.ofSeconds(1));  // doesn't block OS thread
            return fetchData();
        });
    }
}
```

### How they work

```
Platform threads:    1 Java thread = 1 OS thread (expensive)
Virtual threads:     N virtual threads multiplexed onto M platform threads (cheap)

Virtual thread blocks on I/O:
  1. JVM unmounts it from the carrier (platform) thread
  2. Carrier thread picks up another virtual thread
  3. When I/O completes, virtual thread is remounted on any available carrier
```

### When to use

| Use Virtual Threads | Stick with Platform Threads |
|---|---|
| I/O-bound work (HTTP, DB, file) | CPU-bound computation |
| High concurrency (thousands of tasks) | Few long-running threads |
| Thread-per-request servers | Fork/Join parallelism |

### Pitfalls

```java
// BAD — synchronized pins the virtual thread to its carrier
synchronized(lock) {
    database.query();  // virtual thread can't unmount!
}

// GOOD — use ReentrantLock instead
lock.lock();
try { database.query(); }  // virtual thread can unmount during I/O
finally { lock.unlock(); }

// BAD — ThreadLocal with virtual threads (millions of copies)
ThreadLocal<ExpensiveObject> cache = ThreadLocal.withInitial(...);

// GOOD — use ScopedValue instead
ScopedValue<RequestContext> CTX = ScopedValue.newInstance();
```

---

## 24. Reactive Streams / Flow API (Java 9+)

For backpressure-aware async processing:

```java
SubmissionPublisher<String> publisher = new SubmissionPublisher<>();

publisher.subscribe(new Flow.Subscriber<>() {
    private Flow.Subscription subscription;

    public void onSubscribe(Flow.Subscription s) {
        this.subscription = s;
        s.request(1);  // backpressure: request 1 item at a time
    }
    public void onNext(String item) {
        process(item);
        subscription.request(1);
    }
    public void onError(Throwable t) { log.error("Error", t); }
    public void onComplete() { log.info("Done"); }
});

publisher.submit("event1");
publisher.submit("event2");
publisher.close();
```

---

## 25. wait/notify — Spurious Wakeups & the while Loop

### The Problem: `if` vs `while` on `wait()`

```java
// ❌ WRONG — using if
synchronized (lock) {
    if (queue.isEmpty()) {
        lock.wait();       // wakes up...
    }
    item = queue.remove(); // ...but queue might STILL be empty!
}
```

**Three reasons the queue can still be empty after `wait()` returns:**

1. **Spurious wakeup** — the JVM/OS is allowed to wake a thread from `wait()` for no reason at all. This is in the Java spec and happens because of how OS-level condition variables (pthreads) work.

2. **Race with other consumers** — Thread A and Thread B are both waiting. Producer adds one item and calls `notifyAll()`. Both wake up, but only one gets the item. The other finds an empty queue.

3. **Condition changed between notify and wakeup** — by the time the waiting thread reacquires the lock, another thread may have already consumed the item.

**Fix — always use `while`:**

```java
// ✅ CORRECT — using while
synchronized (lock) {
    while (queue.isEmpty()) {   // re-check after every wakeup
        lock.wait();
    }
    item = queue.remove();      // guaranteed non-empty
}
```

### How Execution Flows After `wait()` Returns

When a thread calls `lock.wait()`, three things happen:
1. It **releases the lock**
2. It **goes to sleep** (moves to WAITING state)
3. When woken up, it **re-acquires the lock** before continuing

**Execution resumes from the line right after `wait()`** — not from the top of the block.

#### Trace with `if` (broken)

```java
synchronized (lock) {          // line 1: acquire lock
    if (queue.isEmpty()) {     // line 2: check condition
        lock.wait();           // line 3: release lock + sleep
    }                          //         ... wakes up, re-acquires lock
                               //         resumes HERE (line 4)
    item = queue.remove();     // line 4: executes regardless
}
```

```
Thread A                          Thread B (another consumer)
────────                          ────────
lock acquired
queue.isEmpty() → true
wait() → releases lock, sleeps
                                  lock acquired
                                  queue.isEmpty() → true
                                  wait() → releases lock, sleeps

        ← Producer adds 1 item, calls notifyAll() →

WOKEN UP                          WOKEN UP
waiting to re-acquire lock...     waiting to re-acquire lock...
lock acquired ✅
                                  (blocked, waiting for lock)
resumes at line 4
queue.remove() → gets the item ✅
releases lock
                                  lock acquired ✅
                                  resumes at line 4
                                  queue.remove() → 💥 EMPTY! NoSuchElementException
```

#### Trace with `while` (correct)

```java
synchronized (lock) {              // line 1: acquire lock
    while (queue.isEmpty()) {      // line 2: check condition ←──┐
        lock.wait();               // line 3: release lock + sleep│
    }                              //         wakes up, re-acquires lock
                                   //         jumps back to line 2 ──┘
    item = queue.remove();         // line 4: only reached when NOT empty
}
```

```
Thread A                          Thread B
────────                          ────────
lock acquired
queue.isEmpty() → true
wait() → sleeps
                                  lock acquired
                                  queue.isEmpty() → true
                                  wait() → sleeps

        ← Producer adds 1 item, calls notifyAll() →

WOKEN UP                          WOKEN UP
lock acquired ✅
                                  (blocked, waiting for lock)
→ back to while condition
queue.isEmpty() → false ✅
exits while loop
queue.remove() → gets the item ✅
releases lock
                                  lock acquired ✅
                                  → back to while condition
                                  queue.isEmpty() → true ❗
                                  wait() → goes back to sleep 😴
                                  (safe! no crash)
```

**The key insight:**

```
if:      check → wait → resume → SKIP check → execute    💥
while:   check → wait → resume → RE-CHECK → maybe wait again   ✅
```

### `notify()` vs `notifyAll()`

| | `notify()` | `notifyAll()` |
|---|---|---|
| Wakes | One random waiting thread | All waiting threads |
| Risk | Can cause livelock/starvation | Slightly less efficient (thundering herd) |
| Safe? | Only if ALL waiters wait on the SAME condition | Always safe (with `while` loop) |

**When `notify()` breaks:**

```java
// Two different conditions, same lock
// Consumer waits for: !queue.isEmpty()
// Producer waits for: !queue.isFull()

// If producer calls notify() after adding an item,
// it might wake up ANOTHER PRODUCER instead of a CONSUMER.
// Now nobody processes the item.
```

**Rule of thumb:** use `notifyAll()` unless all waiters wait on the exact same condition.

### The Complete Correct Pattern

```java
class BoundedQueue<T> {
    private final Queue<T> queue = new LinkedList<>();
    private final int capacity;
    private final Object lock = new Object();

    void put(T item) throws InterruptedException {
        synchronized (lock) {
            while (queue.size() == capacity) {  // while, not if
                lock.wait();
            }
            queue.add(item);
            lock.notifyAll();                   // notifyAll, not notify
        }
    }

    T take() throws InterruptedException {
        synchronized (lock) {
            while (queue.isEmpty()) {           // while, not if
                lock.wait();
            }
            T item = queue.remove();
            lock.notifyAll();                   // wake producers waiting on full
            return item;
        }
    }
}
```

### Better Alternative: `Condition` (separates wait conditions)

```java
class BoundedQueue<T> {
    private final Queue<T> queue = new LinkedList<>();
    private final int capacity;
    private final ReentrantLock lock = new ReentrantLock();
    private final Condition notEmpty = lock.newCondition();  // consumers wait here
    private final Condition notFull  = lock.newCondition();  // producers wait here

    void put(T item) throws InterruptedException {
        lock.lock();
        try {
            while (queue.size() == capacity) {
                notFull.await();          // only producers wait here
            }
            queue.add(item);
            notEmpty.signal();            // wake ONE consumer — safe now!
        } finally { lock.unlock(); }
    }

    T take() throws InterruptedException {
        lock.lock();
        try {
            while (queue.isEmpty()) {
                notEmpty.await();         // only consumers wait here
            }
            T item = queue.remove();
            notFull.signal();             // wake ONE producer — safe now!
            return item;
        } finally { lock.unlock(); }
    }
}
```

### Summary Rules

| Rule | Why |
|---|---|
| Always `while`, never `if` around `wait()`/`await()` | Spurious wakeups + race with other consumers |
| Prefer `notifyAll()` over `notify()` with intrinsic locks | `notify()` can wake the wrong waiter |
| Prefer `Condition` over `wait()`/`notify()` | Separate conditions let you use `signal()` safely |
| Prefer `BlockingQueue` over hand-rolling any of this | Already handles all of the above correctly |

---

## 26. Concept Map

```
Java Multithreading
├── Thread Basics
│   ├── Creation (Thread, Runnable, Callable)
│   ├── Lifecycle & States
│   ├── Interruption
│   └── ThreadLocal / ScopedValue
├── Synchronization
│   ├── synchronized (intrinsic locks)
│   ├── ReentrantLock
│   ├── ReadWriteLock / StampedLock
│   ├── Atomic classes (CAS)
│   └── volatile
├── Memory Model
│   ├── Happens-before
│   ├── Visibility & Ordering
│   └── Safe publication
├── High-Level Constructs
│   ├── Executors & Thread Pools
│   ├── CompletableFuture
│   ├── Fork/Join & Parallel Streams
│   ├── Concurrent Collections
│   └── Coordination (Latch, Barrier, Semaphore, Phaser)
├── Modern Java (21+)
│   ├── Virtual Threads
│   ├── Structured Concurrency
│   └── Scoped Values
├── Patterns
│   ├── Immutability
│   ├── Confinement
│   ├── Producer-Consumer
│   └── Thread safety patterns
├── Problems
│   ├── Deadlock / Livelock / Starvation
│   ├── Race conditions
│   ├── Spurious wakeups
│   └── Exception handling
├── wait/notify
│   ├── Always use while (not if) around wait()
│   ├── Prefer notifyAll() over notify()
│   ├── Prefer Condition over wait/notify
│   └── Prefer BlockingQueue over hand-rolling
└── Reactive
    └── Flow API / Reactive Streams
```

### Quick Decision Guide

| Need | Use |
|---|---|
| Simple mutual exclusion | `synchronized` or `ReentrantLock` |
| Read-heavy shared data | `ReadWriteLock` or `ConcurrentHashMap` |
| Counter under contention | `LongAdder` |
| Async pipeline | `CompletableFuture` |
| Lightweight concurrency (Kotlin) | Coroutines |
| Producer-consumer | `BlockingQueue` |
| Millions of concurrent tasks (Java 21+) | Virtual threads |
| I/O-bound high concurrency | Virtual threads |
| CPU-bound parallelism | Fork/Join / Parallel Streams |
| Fail-fast group of tasks | Structured Concurrency |

---

## 27. Topics for Further Research

The following topics were mentioned during discussion but not yet explored in depth. Pick up here to continue the deep dive.

### Lock-Free / Wait-Free Programming
- Compare-and-swap (CAS) based algorithms in detail
- Building lock-free data structures (queues, stacks, hash maps)
- The ABA problem — what it is, why CAS is vulnerable, and how `AtomicStampedReference` solves it
- Wait-free vs lock-free vs obstruction-free guarantees
- `VarHandle` (Java 9+) for low-level atomic operations

### Double-Checked Locking
- The classic broken singleton pattern without `volatile`
- Why instruction reordering breaks it
- The correct version with `volatile`
- Why you should just use `enum` or `Holder` pattern instead

### Lock Striping
- How `ConcurrentHashMap` segments its internal table
- Striped locking vs single lock — throughput tradeoffs
- Guava's `Striped<Lock>` utility
- When to use lock striping in your own code

### Actor Model
- Akka (JVM) — actors with mailboxes, supervision trees
- Kotlin actors via channels
- Actor model vs shared-memory concurrency — tradeoffs
- When actors are the right choice

### Software Transactional Memory (STM)
- Database-like transactions for in-memory state
- Clojure's STM implementation on the JVM
- Optimistic vs pessimistic concurrency control
- Why STM hasn't become mainstream in Java

### Livelock and Starvation
- Livelock examples — two threads yielding to each other forever
- Starvation with unfair locks
- Priority inversion — real-world examples (Mars Pathfinder bug)
- Fairness settings in `ReentrantLock(true)` and `Semaphore(n, true)`

### Thread Dumps and Debugging
- Taking thread dumps: `jstack`, `kill -3`, JMX
- Reading thread dump output — states, lock ownership, waiting threads
- Detecting deadlocks from thread dumps
- Tools: VisualVM, JConsole, async-profiler
- Flight Recorder (JFR) for production profiling

### Advanced Virtual Thread Topics
- Carrier thread pinning — when and why it happens
- Monitoring virtual threads — no thread pools to size
- Migration strategy from platform threads to virtual threads
- Virtual threads + structured concurrency together
- Performance characteristics and benchmarks
