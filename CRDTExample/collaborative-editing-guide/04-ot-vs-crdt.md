# OT vs CRDT Comparison

## Core Difference

**OT (Operational Transformation)**
- Transforms operations based on concurrent operations
- Requires central server or complex coordination
- Operations depend on context

**CRDT (Conflict-free Replicated Data Type)**
- Commutative operations that don't need transformation
- Fully decentralized (peer-to-peer)
- Operations independent of context

## The Fundamental Mental Model

The philosophical difference in one line:

- **OT**: "Operations arrived in the wrong order — let me *fix* them to produce the right result"
- **CRDT**: "I designed my operations so that *every* order is the right order"

OT accepts that concurrent operations conflict and resolves them after the fact via transformation. CRDT eliminates conflicts by construction — the data structure's algebraic properties (commutativity, idempotency, associativity) guarantee convergence regardless of operation order. This is why CRDT correctness is mathematically provable while OT correctness depends on getting every transformation function right for every combination of operation types.

## Detailed Comparison

| Aspect | OT | CRDT |
|--------|----|----- |
| **Coordination** | Needs central server | Fully decentralized |
| **Complexity** | Transformation logic complex | Data structure complex |
| **Performance** | Lower memory, faster ops | Higher memory (metadata) |
| **Network** | Requires reliable ordering | Works with any network |
| **Offline** | Difficult (needs server) | Easy (merge when online) |
| **Correctness** | Hard to prove | Mathematically proven |
| **Latency** | Server round-trip | Direct peer-to-peer |
| **Message Size** | Small (~50 bytes) | Large (~150 bytes) |
| **Batching** | Harder | Easier |

## Complexity Comparison

### OT Complexity

**Transformation Matrix Problem**:
```
2 operation types = 4 transformation functions
5 operation types = 25 transformation functions
10 operation types = 100 transformation functions!
```

**Each function has edge cases**:
```javascript
// Just insert vs insert:
function transformInsertInsert(op1, op2) {
  if (op2.position < op1.position) {
    // Case 1: op2 before op1
  }
  if (op2.position > op1.position) {
    // Case 2: op2 after op1
  }
  if (op2.position === op1.position) {
    // Case 3: Same position
    if (op2.userId < op1.userId) {
      // Case 3a: Tie-break by user
    }
    if (op2.userId === op1.userId) {
      // Case 3b: Same user, use timestamp
    }
  }
}
```

**Delete vs delete is nightmare**:
```javascript
function transformDeleteDelete(op1, op2) {
  // Case 1: op2 deletes before op1
  // Case 2: op2 deletes after op1
  // Case 3: Partial overlap from left
  // Case 4: Partial overlap from right
  // Case 5: op2 completely contains op1
  // Case 6: op1 completely contains op2
  // ... more cases!
}
```

### CRDT Complexity

**Much simpler - just define merge**:
```javascript
// G-Counter CRDT - complete implementation
class GCounter {
  constructor(nodeId) {
    this.nodeId = nodeId;
    this.counts = {[nodeId]: 0};
  }
  
  increment() {
    this.counts[this.nodeId]++;
  }
  
  merge(other) {
    for (let [node, count] of Object.entries(other.counts)) {
      this.counts[node] = Math.max(this.counts[node] || 0, count);
    }
  }
  
  value() {
    return Object.values(this.counts).reduce((a, b) => a + b, 0);
  }
}

// That's it! No transformation matrix needed.
```

## Code Size Comparison

**Real Libraries**:
```
OT Libraries:
- ShareJS: ~15,000 lines
- ot.js: ~3,000 lines

CRDT Libraries:
- Yjs: ~8,000 lines (includes many features)
- Automerge: ~5,000 lines
```

Even with metadata storage, CRDT logic is simpler.

## Network Efficiency

### Network Calls

**Both typically use server** (similar call count):
```
Client A → Server → Client B

One operation = 3 network calls:
1. Client A → Server
2. Server → Client B
3. Server → Client C
```

### Message Size

**OT Message** (small):
```javascript
{
  type: "insert",
  position: 42,
  char: "X",
  version: 5
}
// ~50 bytes
```

**CRDT Message** (larger):
```javascript
{
  type: "insert",
  id: "clientA-1674567890-abc123",
  char: "X",
  afterId: "clientB-1674567889-def456",
  timestamp: 1674567890,
  clientId: "clientA",
  lamportClock: 42
}
// ~150 bytes (3x larger)
```

### Bandwidth Comparison

**Scenario: 100 characters typed**

**OT**:
```
100 ops × 50 bytes × 2 (send + receive) = 10 KB
```

**CRDT**:
```
100 ops × 150 bytes × 2 (send + receive) = 30 KB
```

**CRDT uses 3x more bandwidth!**

### Batching Ability

**OT**: Harder to batch (operations depend on order)

**CRDT**: Easy to batch (operations commutative)

```javascript
// CRDT can batch offline operations
Client types "hello" offline:
h, e, l, l, o (no network calls)

When online:
[h, e, l, l, o] → Server (1 call instead of 5)
```

## When to Use Which

### Use OT When:

✅ Central server exists (most web apps)
✅ Low bandwidth critical
✅ Simple data structures (plain text)
✅ Real-time only (no offline support needed)
✅ Mature libraries available

**Examples:**
- Google Docs
- Etherpad
- Real-time dashboards with central server

### Use CRDT When:

✅ Peer-to-peer needed
✅ Offline support required
✅ No central server available
✅ Complex data structures (JSON, rich text)
✅ Strong consistency guarantees needed
✅ Mobile/distributed systems

**Examples:**
- Figma
- Apple Notes
- Notion
- Distributed databases
- Mobile-first apps

## Real-World Implementations

### Google Docs (OT)
```
Architecture:
- Central server coordinates all edits
- Continuous small messages (~50 bytes)
- Every keystroke → server → clients
- High frequency, low latency
- 15+ years of optimization

Bandwidth for 1 minute typing (60 chars):
60 ops × 50 bytes × 2 = 6 KB
```

### Figma (CRDT)
```
Architecture:
- Batched updates every 100ms
- Multiple operations bundled
- ~150 bytes per operation
- Lower frequency, slightly higher latency

Bandwidth for 1 minute typing (60 chars):
60 ops × 150 bytes × 2 = 18 KB
But batched into ~10 messages instead of 60
```

### Notion (Hybrid)
```
Architecture:
- CRDT for block structure
- OT for text within blocks
- Best of both worlds
```

## Hidden Complexity of OT

### 1. Correctness Hard to Prove

```
OT requires proving transformation properties:
- TP1: Transformation property 1
- TP2: Transformation property 2

Mathematically complex, easy to get wrong.
Many OT implementations have subtle bugs.
```

### 2. Three-Way Concurrent Operations

```javascript
// Exponentially harder with more concurrent ops
User A: insert("X", 1)
User B: insert("Y", 2)  
User C: delete(1, 1)

// Need to transform each against each:
transform(A, B), transform(A, C)
transform(B, A), transform(B, C)
transform(C, A), transform(C, B)

// And compose transformations:
transform(transform(A, B), C)
// Must equal:
transform(A, transform(B, C))
// (TP2 property)
```

### 3. Undo/Redo is Nightmare

```javascript
// OT undo requires:
// 1. Invert the operation
// 2. Transform inverse against all subsequent operations
// 3. Apply transformed inverse

// Extremely complex!
```

## Modern Trend

**CRDTs are winning** for new applications:

**Why?**
- Offline-first apps
- Mobile devices
- Distributed systems
- Mathematical correctness
- Simpler to implement

**But OT still used in**:
- Google Docs (legacy, heavily optimized)
- Systems with existing central servers
- Simple text editing

## Decision Tree

```
Do you have a central server?
├─ YES
│   └─ Is offline support critical?
│       ├─ YES → Use CRDT
│       └─ NO → Use OT (simpler, faster)
│
└─ NO (P2P, distributed)
    └─ Must use CRDT
```

## Summary Table

| Factor | OT Winner | CRDT Winner |
|--------|-----------|-------------|
| Implementation complexity | | ✅ |
| Message size | ✅ | |
| Bandwidth usage | ✅ | |
| Offline support | | ✅ |
| Peer-to-peer | | ✅ |
| Mathematical correctness | | ✅ |
| Batching ability | | ✅ |
| Real-time latency | ✅ | |
| Memory usage | ✅ | |

## Key Takeaways

1. **OT is more complex** to implement correctly than CRDT
2. **OT uses less bandwidth** (2-3x smaller messages)
3. **CRDT is mathematically proven** correct
4. **Network calls are similar** for both (with server)
5. **CRDT better for offline** and distributed systems
6. **Modern trend favors CRDT** for new applications
7. **OT still viable** for central server architectures

## Recommendation

**For new projects**: Use CRDT unless you have specific reasons for OT

**Reasons to use OT**:
- Maintaining legacy system
- Bandwidth extremely limited
- Central server already in place
- Simple text editing only

**Reasons to use CRDT**:
- Offline support needed
- Mobile/distributed app
- Complex data structures
- Want mathematical guarantees
- Easier maintenance
