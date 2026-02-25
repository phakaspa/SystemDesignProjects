# CRDTs (Conflict-free Replicated Data Types)

## What are CRDTs?

A CRDT is a data structure that can be replicated across multiple nodes and updated independently without coordination, yet always converges to the same state.

### Core Concept

Multiple users/nodes can modify the same data simultaneously offline, and when they sync, changes merge automatically without conflicts.

### Key Properties

1. **Eventually Consistent**: All replicas converge to same state
2. **No Coordination**: No locks, no central authority needed
3. **Commutative**: Order of operations doesn't matter
4. **Idempotent**: Applying same operation multiple times = applying once

## Understanding Commutativity

**Commutative** means the order of operations doesn't affect the final result.

### Mathematical Definition
An operation ⊕ is commutative if: `a ⊕ b = b ⊕ a`

### Examples

**Commutative (order doesn't matter):**
- Addition: `3 + 5 = 5 + 3 = 8`
- Multiplication: `4 × 2 = 2 × 4 = 8`
- Set union: `{1,2} ∪ {3,4} = {3,4} ∪ {1,2} = {1,2,3,4}`
- Max: `max(5, 10) = max(10, 5) = 10`

**Non-Commutative (order matters):**
- Subtraction: `10 - 3 = 7` but `3 - 10 = -7` ❌
- Division: `10 ÷ 2 = 5` but `2 ÷ 10 = 0.2` ❌
- String concatenation: `"hello" + "world"` ≠ `"world" + "hello"` ❌

### Why It Matters for CRDTs

In distributed systems, operations arrive in **different orders** at different nodes:

```
Node A receives: [op1, op2, op3]
Node B receives: [op2, op1, op3]
Node C receives: [op3, op1, op2]
```

If operations are commutative, all nodes converge to the same state regardless of order.

### How CRDTs Guarantee Commutativity

CRDTs don't just hope operations commute — they enforce it through mathematical structure. The core idea is a **join-semilattice**: a structure where merging always moves "forward" toward a single consistent state via a **least upper bound (LUB)**.

#### State-based CRDTs: Commutative Merge Functions

The merge function computes the LUB of two states. LUB is commutative by definition:

```
merge(A, B) = merge(B, A)    ← always true
```

Each CRDT picks a merge function that is naturally commutative:

| CRDT | Merge Function | Why It Commutes |
|------|---------------|-----------------|
| G-Counter | `max()` per node | `max(a,b) = max(b,a)` |
| G-Set | Set union | `A ∪ B = B ∪ A` |
| LWW-Register | Higher timestamp wins | Comparison is symmetric |
| PN-Counter | `max()` on both internal G-Counters | Composed of commutative ops |

**G-Counter example:**
```
Node A state: {A: 3, B: 1}
Node B state: {A: 2, B: 5}

merge = {A: max(3,2), B: max(1,5)} = {A: 3, B: 5}

Reversed:
merge = {A: max(2,3), B: max(5,1)} = {A: 3, B: 5}  ← same result
```

#### Operation-based CRDTs: Commutative Operations by Design

Here, the allowed operations are restricted to ones that naturally commute:

**G-Set** — only allows `add()`. Set union is commutative:
```
{} → add(x) → add(y) → {x, y}
{} → add(y) → add(x) → {x, y}   ← same result
```

**G-Counter** — only allows `increment()`. Addition is commutative:
```
0 → +1 → +3 → 4
0 → +3 → +1 → 4   ← same result
```

#### Handling Non-Commutative Operations (add + remove)

Raw add/remove on a set is NOT commutative:
```
{} → add(x) → remove(x) → {}
{} → remove(x) → add(x) → {x}   ← different! ❌
```

CRDTs solve this by **adding metadata** that makes the operations commutative:

**OR-Set approach** — tag each add with a unique ID:
- `add("x")` creates a unique tag: `{x: {tag1}}`
- `remove("x")` only removes tags the node has *seen*
- A concurrent add creates a *new* tag the remove doesn't know about

```
Node A: add("x", tag=1)          Node B: remove("x", seen_tags={1})
        ↓                                 ↓
        add("x", tag=2)                   (tag 2 not seen, survives)

Result: {"x": {tag=2}}  ← add wins for unseen concurrent adds
```

**LWW-Register approach** — attach timestamps:
- Concurrent writes resolved by `max(timestamp)` which is commutative
- Tie-break with node ID comparison (also commutative)

#### The General Pattern

CRDTs guarantee commutativity by:

1. **Choosing inherently commutative functions** — `max`, `union`, `OR`
2. **Restricting operations** — only allow ops that commute (grow-only)
3. **Adding metadata** — unique tags, timestamps, or vector clocks transform non-commutative ops into commutative ones
4. **Defining deterministic conflict resolution** — when true conflicts occur, a symmetric tie-breaking rule ensures all nodes agree

This is why CRDTs are described as "mathematically proven correct" — convergence isn't a best-effort property, it's a guaranteed consequence of the algebraic structure.

## CRDT Types

### Operation-based CRDT (CmRDT)
- Broadcasts **operations** (what changed)
- Example: "increment by 1", "add item X"
- Operations must be commutative
- Requires reliable, exactly-once delivery

### State-based CRDT (CvRDT)
- Broadcasts **full state** (current value)
- Example: "my counter is 5", "my set is {A, B, C}"
- States merged using merge function
- Can tolerate message loss and duplication

### Delta-State CRDT (Hybrid)
- Broadcasts **changed state** (delta)
- Best of both worlds
- Small messages like operation-based
- Unreliable network OK like state-based

## Common CRDT Types

### 1. G-Counter (Grow-only Counter)

**Type**: State-based (CvRDT)

**Use case**: Increment-only counter (likes, views)

**Implementation**:
```javascript
class GCounter {
  constructor(nodeId) {
    this.nodeId = nodeId;
    this.counts = {[nodeId]: 0};
  }
  
  increment() {
    this.counts[this.nodeId]++;
  }
  
  value() {
    return Object.values(this.counts).reduce((a, b) => a + b, 0);
  }
  
  merge(other) {
    for (let [node, count] of Object.entries(other.counts)) {
      this.counts[node] = Math.max(this.counts[node] || 0, count);
    }
  }
}
```

**Example**:
```javascript
const node1 = new GCounter('node1');
const node2 = new GCounter('node2');

node1.increment(); // node1: 1
node2.increment(); // node2: 1
node2.increment(); // node2: 2

node1.merge(node2); // Both converge to 3
console.log(node1.value()); // 3
```

### 2. PN-Counter (Positive-Negative Counter)

**Type**: State-based (CvRDT)

**Use case**: Counter with increment and decrement

**Implementation**: Two G-Counters (increments and decrements)

```javascript
class PNCounter {
  constructor(nodeId) {
    this.increments = new GCounter(nodeId);
    this.decrements = new GCounter(nodeId);
  }
  
  increment() {
    this.increments.increment();
  }
  
  decrement() {
    this.decrements.increment();
  }
  
  value() {
    return this.increments.value() - this.decrements.value();
  }
  
  merge(other) {
    this.increments.merge(other.increments);
    this.decrements.merge(other.decrements);
  }
}
```

### 3. G-Set (Grow-only Set)

**Type**: State-based (CvRDT)

**Use case**: Add-only collection (tags, labels)

**Merge**: Union of sets

```javascript
class GSet {
  constructor() {
    this.elements = new Set();
  }
  
  add(element) {
    this.elements.add(element);
  }
  
  has(element) {
    return this.elements.has(element);
  }
  
  merge(other) {
    for (let elem of other.elements) {
      this.elements.add(elem);
    }
  }
}
```

### 4. OR-Set (Observed-Remove Set)

**Type**: Both (can be operation-based or state-based)

**Use case**: Set with add and remove operations

**Key idea**: Track unique IDs for each add operation

```javascript
class ORSet {
  constructor() {
    this.elements = new Map(); // element → Set of unique IDs
  }
  
  add(element) {
    const uniqueId = generateUniqueId();
    
    if (!this.elements.has(element)) {
      this.elements.set(element, new Set());
    }
    this.elements.get(element).add(uniqueId);
    
    return {type: 'add', element, id: uniqueId};
  }
  
  remove(element) {
    const idsToRemove = this.elements.get(element) || new Set();
    this.elements.delete(element);
    
    return {type: 'remove', element, ids: Array.from(idsToRemove)};
  }
  
  has(element) {
    return this.elements.has(element) && this.elements.get(element).size > 0;
  }
  
  merge(other) {
    for (let [elem, ids] of other.elements) {
      if (!this.elements.has(elem)) {
        this.elements.set(elem, new Set());
      }
      for (let id of ids) {
        this.elements.get(elem).add(id);
      }
    }
  }
}
```

**Why tracking IDs works**:
```
Node A:                    Node B:
add("apple", id=A1)       add("apple", id=B1)
   ↓                         ↓
{"apple": [A1]}           {"apple": [B1]}
   ↓                         ↓
add("apple", id=A2)       remove("apple", [B1])
   ↓                         ↓
{"apple": [A1, A2]}       {"apple": []}
   ↓                         ↓
remove("apple", [A1,A2])  add("apple", id=B2)
   ↓                         ↓
{"apple": []}             {"apple": [B2]}

After sync (both nodes):
{"apple": [B2]}  ← Same result!
```

### 5. LWW-Register (Last-Write-Wins Register)

**Type**: State-based (CvRDT)

**Use case**: Single value with conflict resolution (user preferences, config)

**Merge**: Keep value with latest timestamp

```javascript
class LWWRegister {
  constructor(nodeId) {
    this.nodeId = nodeId;
    this.value = null;
    this.timestamp = 0;
  }
  
  set(value) {
    this.value = value;
    this.timestamp = Date.now();
  }
  
  get() {
    return this.value;
  }
  
  merge(other) {
    if (other.timestamp > this.timestamp) {
      this.value = other.value;
      this.timestamp = other.timestamp;
    } else if (other.timestamp === this.timestamp) {
      // Tie-break using nodeId
      if (other.nodeId > this.nodeId) {
        this.value = other.value;
      }
    }
  }
}
```

### 6. RGA (Replicated Growable Array)

**Type**: Both (commonly operation-based for text editing)

**Use case**: Text editing, ordered lists

**Key idea**: Each character has unique ID and causal reference

```javascript
class RGA {
  constructor(nodeId) {
    this.nodeId = nodeId;
    this.chars = []; // [{id, char, afterId, deleted}]
    this.counter = 0;
  }
  
  insert(afterId, char) {
    const id = `${this.nodeId}-${this.counter++}`;
    this.chars.push({id, char, afterId, deleted: false});
    return {id, char, afterId};
  }
  
  delete(id) {
    const char = this.chars.find(c => c.id === id);
    if (char) char.deleted = true;
    return {id, deleted: true};
  }
  
  getText() {
    return this.chars
      .filter(c => !c.deleted)
      .sort(this.causalOrder)
      .map(c => c.char)
      .join('');
  }
  
  causalOrder(a, b) {
    // Sort by causal dependencies
    // Implementation depends on specific RGA variant
  }
}
```

## CRDT Type Categories

| CRDT | Primary Category | Can Be Other? | Best For |
|------|-----------------|---------------|----------|
| G-Counter | State-based | No | Simple counters |
| PN-Counter | State-based | No | Counters with decrement |
| G-Set | State-based | No | Append-only collections |
| OR-Set | **Both** | ✅ Yes | Sets with add/remove |
| LWW-Register | State-based | Rarely | Single values (config) |
| RGA | **Both** (usually op-based) | ✅ Yes | Text editing, lists |

## Real-World Uses

**Collaborative Editing**
- Google Docs (moving to CRDT)
- Figma
- Notion

**Distributed Databases**
- Riak
- Redis (with CRDT modules)
- Cassandra counters

**Mobile Apps**
- Offline-first apps that sync later
- Apple Notes
- Trello

**Gaming**
- Multiplayer game state synchronization

**Chat Applications**
- Message ordering and delivery

## Trade-offs

**Pros:**
- No conflicts, no coordination overhead
- Works offline
- High availability
- Scales horizontally
- Mathematically proven correct

**Cons:**
- More complex than traditional data structures
- Higher memory usage (stores metadata)
- Some operations hard to implement
- Cannot enforce constraints (e.g., "balance must be positive")

**Key Insight**: CRDTs sacrifice strong consistency for availability and partition tolerance (AP in CAP theorem).
