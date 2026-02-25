# Operational Transformation (OT)

## What is OT?

Operational Transformation is a technique for maintaining consistency in collaborative editing by **transforming operations** based on concurrent operations.

When two users edit simultaneously, OT transforms one operation based on the other to maintain consistency.

## Core Concept

### The Problem

```
Initial text: "abc"

User 1: Insert "X" at position 1 → "aXbc"
User 2: Insert "Y" at position 2 → "abYc"
```

If both apply operations as-is:
```
User 1: "abc" → "aXbc" → insert("Y", 2) → "aXYbc" ❌
User 2: "abc" → "abYc" → insert("X", 1) → "aXbYc" ❌

DIVERGED! Different results!
```

### The Solution: Transform Operations

```
User 1's view:
"abc" → insert("X", 1) → "aXbc"
Receive: insert("Y", 2)
Transform: position 2 → position 3 (shifted because X was inserted)
Result: "aXbc" → insert("Y", 3) → "aXbYc" ✅

User 2's view:
"abc" → insert("Y", 2) → "abYc"
Receive: insert("X", 1)
Transform: position 1 stays 1 (no shift needed)
Result: "abYc" → insert("X", 1) → "aXbYc" ✅

CONVERGED! Same result!
```

## How Transformation Works

### Why Position 2 Becomes Position 3

```
Original text: "abc"
Positions:     0 1 2 3

User 1 inserts "X" at position 1:
Text: "a X b c"
       0 1 2 3 4

User 2's position 2 (which meant "before c") is now at position 3:
"a X b c"
 0 1 2 3 4
       ↑
       Position 2 in old text = Position 3 in new text
```

### Transformation Logic

```javascript
function transform(myOp, theirOp) {
  // If they inserted BEFORE my position
  if (theirOp.type === 'insert' && theirOp.position < myOp.position) {
    // Shift my position right by their insertion length
    return {
      ...myOp,
      position: myOp.position + theirOp.text.length
    };
  }
  
  // If they inserted AT my position
  if (theirOp.type === 'insert' && theirOp.position === myOp.position) {
    // Tie-break: use user ID or timestamp
    if (theirOp.userId < myOp.userId) {
      return {
        ...myOp,
        position: myOp.position + theirOp.text.length
      };
    }
  }
  
  // Otherwise, no change needed
  return myOp;
}
```

### The Math

```
Original position: p
Insertion at position: i
Insertion length: len

If i ≤ p:
  new_position = p + len
Else:
  new_position = p
```

## Transformation Rules

### Insert vs Insert

```javascript
function transformInsertInsert(op1, op2) {
  if (op2.position < op1.position) {
    // op2 before op1: shift op1 right
    return {...op1, position: op1.position + op2.length};
  }
  if (op2.position > op1.position) {
    // op2 after op1: no change
    return op1;
  }
  if (op2.position === op1.position) {
    // Same position: tie-break by user ID
    if (op2.userId < op1.userId) {
      return {...op1, position: op1.position + op2.length};
    }
  }
  return op1;
}
```

### Insert vs Delete

```javascript
function transformInsertDelete(insertOp, deleteOp) {
  if (deleteOp.position < insertOp.position) {
    // Delete before insert: shift insert left
    return {
      ...insertOp,
      position: insertOp.position - deleteOp.length
    };
  }
  return insertOp;
}
```

### Delete vs Delete (Complex!)

```javascript
function transformDeleteDelete(op1, op2) {
  // Case 1: op2 deletes before op1
  if (op2.position + op2.length <= op1.position) {
    return {...op1, position: op1.position - op2.length};
  }
  
  // Case 2: op2 deletes after op1
  if (op2.position >= op1.position + op1.length) {
    return op1;
  }
  
  // Case 3: Partial overlap from left
  if (op2.position < op1.position && 
      op2.position + op2.length > op1.position) {
    const overlap = (op2.position + op2.length) - op1.position;
    return {
      ...op1,
      position: op2.position,
      length: op1.length - overlap
    };
  }
  
  // More cases for other overlaps...
}
```

## OT Architecture

### Centralized (Most Common)

```
        Central Server
             |
    Coordinates operations
             |
    /--------+--------\
   /                   \
Client A            Client B
```

### Server Orchestration

```javascript
class OTServer {
  constructor() {
    this.document = "";
    this.version = 0;
    this.history = []; // All operations in order
  }
  
  receiveOperation(clientOp) {
    // KEY DECISION: Does this op need transformation?
    
    if (clientOp.baseVersion === this.version) {
      // ✅ No transformation needed
      // Client is up-to-date
      this.applyDirectly(clientOp);
    } else {
      // ❌ Transformation needed
      // Client is behind, concurrent operations happened
      this.transformAndApply(clientOp);
    }
  }
  
  applyDirectly(op) {
    this.document = this.applyOp(this.document, op);
    this.version++;
    this.history.push(op);
    this.broadcast(op, this.version);
  }
  
  transformAndApply(clientOp) {
    // Get all operations that happened after client's baseVersion
    const concurrentOps = this.history.slice(clientOp.baseVersion);
    
    // Transform client's operation against each concurrent operation
    let transformedOp = clientOp;
    for (let serverOp of concurrentOps) {
      transformedOp = transform(transformedOp, serverOp);
    }
    
    // Apply transformed operation
    this.document = this.applyOp(this.document, transformedOp);
    this.version++;
    this.history.push(transformedOp);
    this.broadcast(transformedOp, this.version);
  }
}
```

### When Transform is Called

**Rule**: Transform when `baseVersion < currentVersion`

```javascript
// Server state
currentVersion = 5
history = [op1, op2, op3, op4, op5]

// Client sends operation
clientOp = {
  type: 'insert',
  position: 2,
  char: 'X',
  baseVersion: 3  // Client was at version 3
}

// Decision:
if (clientOp.baseVersion < currentVersion) {
  // baseVersion 3 < currentVersion 5
  // Client is 2 versions behind
  // Transform against op4 and op5
  
  transformedOp = transform(clientOp, op4);
  transformedOp = transform(transformedOp, op5);
}
```

## Client-Side Logic

```javascript
class OTClient {
  constructor(clientId) {
    this.clientId = clientId;
    this.document = "";
    this.version = 0;
    this.pendingOps = []; // Operations sent but not acknowledged
  }
  
  localEdit(op) {
    // Apply locally immediately
    this.document = this.applyOp(this.document, op);
    
    // Add to pending
    op.baseVersion = this.version;
    op.id = this.generateOpId();
    this.pendingOps.push(op);
    
    // Send to server
    this.sendToServer(op);
  }
  
  receiveFromServer(serverOp) {
    if (this.isMyOp(serverOp)) {
      // My operation was accepted
      this.pendingOps.shift();
      this.version = serverOp.version;
    } else {
      // Someone else's operation
      
      if (this.pendingOps.length > 0) {
        // Transform server op against my pending ops
        let transformedOp = serverOp;
        for (let pending of this.pendingOps) {
          transformedOp = transform(transformedOp, pending);
        }
        
        // Apply transformed op
        this.document = this.applyOp(this.document, transformedOp);
        
        // Transform my pending ops against server op
        this.pendingOps = this.pendingOps.map(pending => 
          transform(pending, serverOp)
        );
      } else {
        // No pending ops, apply directly
        this.document = this.applyOp(this.document, serverOp);
      }
      
      this.version = serverOp.version;
    }
  }
  
  isMyOp(serverOp) {
    return this.pendingOps.length > 0 && 
           this.pendingOps[0].id === serverOp.id;
  }
  
  generateOpId() {
    return `${this.clientId}-${Date.now()}-${Math.random()}`;
  }
}
```

## Identifying Own Operations

### Method 1: Operation ID (Recommended)

```javascript
// Client generates unique ID
const opId = `${clientId}-${timestamp}-${random()}`;

const op = {
  id: opId,
  type: 'insert',
  position: 1,
  char: 'X'
};

// Check if operation is mine
isMyOp(serverOp) {
  return this.pendingOps.has(serverOp.id);
}
```

### Method 2: Client ID + Sequence

```javascript
const op = {
  clientId: this.clientId,
  sequence: this.sequenceNumber++,
  type: 'insert',
  position: 1,
  char: 'X'
};

isMyOp(serverOp) {
  return serverOp.clientId === this.clientId &&
         this.pendingOps[0].sequence === serverOp.sequence;
}
```

## Complete Example Timeline

### Initial State
```
Server: document = "abc", version = 0
Client A: document = "abc", version = 0
Client B: document = "abc", version = 0
```

### T1: Client A sends operation
```javascript
// Client A
localOp = {type: 'insert', position: 1, char: 'X', baseVersion: 0}

// Server receives
// baseVersion (0) === currentVersion (0)? YES
// ✅ No transformation needed
document = "aXbc"
version = 1
broadcast to Client B
```

### T2: Client B sends operation (concurrent)
```javascript
// Client B (still at version 0)
localOp = {type: 'insert', position: 2, char: 'Y', baseVersion: 0}

// Server receives
// baseVersion (0) === currentVersion (1)? NO
// ❌ Transformation needed!

// Transform against Client A's operation
transformedOp = transform(
  {type: 'insert', position: 2, char: 'Y'},
  {type: 'insert', position: 1, char: 'X'}
)
// Result: {type: 'insert', position: 3, char: 'Y'}

document = "aXbYc"
version = 2
broadcast to all clients
```

### T3: Clients receive updates
```javascript
// Client A receives Client B's transformed op
document = "aXbYc"
version = 2

// Client B receives both operations
// First: Client A's op
document = "aXbc"
version = 1

// Then: Own op (transformed by server)
document = "aXbYc"
version = 2

// Both converged! ✅
```

## Complexity

### Transformation Matrix Problem

For N operation types, need N × N transformation functions:

```
2 types (insert, delete) = 4 functions
5 types = 25 functions
10 types = 100 functions!
```

### Edge Cases Everywhere

- Overlapping deletes
- Same position inserts
- Three-way concurrent operations
- Undo/redo operations

### Why It's Hard

```javascript
// Just delete vs delete has many cases:
// 1. Delete before delete
// 2. Delete after delete
// 3. Partial overlap from left
// 4. Partial overlap from right
// 5. One delete contains the other
// 6. Deletes are identical
// ... and more!
```

## Real-World Usage

**Google Docs**: Uses OT (since 2006)
- Heavily optimized over 15+ years
- Complex codebase
- Occasional bugs still occur

**Why Google uses OT**:
- Historical reasons (started before CRDTs matured)
- Massive investment in infrastructure
- Central server architecture already in place

## Summary

**OT transforms operations** to maintain consistency in collaborative editing.

**Key concepts**:
- Version tracking
- Transformation functions
- Server orchestration
- Client-side pending operations

**Complexity**: High (transformation matrix, edge cases)

**Best for**: Central server architecture with real-time requirements
