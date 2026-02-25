# Implementation Examples and Best Practices

## CRDT Implementation Examples

### 1. Simple Counter (G-Counter)

```javascript
class GCounter {
  constructor(nodeId) {
    this.nodeId = nodeId;
    this.counts = {[nodeId]: 0};
  }
  
  increment() {
    this.counts[this.nodeId] = (this.counts[this.nodeId] || 0) + 1;
  }
  
  value() {
    return Object.values(this.counts).reduce((sum, count) => sum + count, 0);
  }
  
  merge(other) {
    for (let [node, count] of Object.entries(other.counts)) {
      this.counts[node] = Math.max(this.counts[node] || 0, count);
    }
  }
  
  toJSON() {
    return {
      nodeId: this.nodeId,
      counts: this.counts
    };
  }
  
  static fromJSON(json) {
    const counter = new GCounter(json.nodeId);
    counter.counts = json.counts;
    return counter;
  }
}

// Usage
const node1 = new GCounter('node1');
const node2 = new GCounter('node2');

node1.increment(); // node1: 1
node2.increment(); // node2: 1
node2.increment(); // node2: 2

// Sync
node1.merge(node2);
console.log(node1.value()); // 3
```

### 2. Shopping Cart (OR-Set)

```javascript
class ShoppingCart {
  constructor(userId) {
    this.userId = userId;
    this.items = new Map(); // itemId → Set of unique add IDs
    this.counter = 0;
  }
  
  addItem(itemId, itemData) {
    const uniqueId = `${this.userId}-${Date.now()}-${this.counter++}`;
    
    if (!this.items.has(itemId)) {
      this.items.set(itemId, {
        data: itemData,
        addIds: new Set()
      });
    }
    
    this.items.get(itemId).addIds.add(uniqueId);
    
    return {
      type: 'add',
      itemId,
      itemData,
      uniqueId,
      timestamp: Date.now()
    };
  }
  
  removeItem(itemId) {
    const item = this.items.get(itemId);
    if (!item) return null;
    
    const addIds = Array.from(item.addIds);
    this.items.delete(itemId);
    
    return {
      type: 'remove',
      itemId,
      addIds,
      timestamp: Date.now()
    };
  }
  
  getItems() {
    const result = [];
    for (let [itemId, item] of this.items) {
      if (item.addIds.size > 0) {
        result.push({
          id: itemId,
          ...item.data
        });
      }
    }
    return result;
  }
  
  merge(operation) {
    if (operation.type === 'add') {
      if (!this.items.has(operation.itemId)) {
        this.items.set(operation.itemId, {
          data: operation.itemData,
          addIds: new Set()
        });
      }
      this.items.get(operation.itemId).addIds.add(operation.uniqueId);
    } else if (operation.type === 'remove') {
      const item = this.items.get(operation.itemId);
      if (item) {
        for (let addId of operation.addIds) {
          item.addIds.delete(addId);
        }
        if (item.addIds.size === 0) {
          this.items.delete(operation.itemId);
        }
      }
    }
  }
}

// Usage
const cart1 = new ShoppingCart('user1');
const cart2 = new ShoppingCart('user2');

// User 1 adds item
const op1 = cart1.addItem('item-123', {name: 'Laptop', price: 999});

// User 2 adds same item (different add)
const op2 = cart2.addItem('item-123', {name: 'Laptop', price: 999});

// User 1 removes item
const op3 = cart1.removeItem('item-123');

// Sync operations
cart2.merge(op1);
cart2.merge(op3);
cart1.merge(op2);

// Both carts converge: item-123 still exists (from user2's add)
console.log(cart1.getItems()); // [{id: 'item-123', name: 'Laptop', price: 999}]
console.log(cart2.getItems()); // [{id: 'item-123', name: 'Laptop', price: 999}]
```

### 3. User Preferences (LWW-Register)

```javascript
class UserPreferences {
  constructor(userId) {
    this.userId = userId;
    this.preferences = new Map(); // key → {value, timestamp, userId}
  }
  
  set(key, value) {
    const timestamp = Date.now();
    this.preferences.set(key, {
      value,
      timestamp,
      userId: this.userId
    });
    
    return {
      type: 'set',
      key,
      value,
      timestamp,
      userId: this.userId
    };
  }
  
  get(key) {
    const pref = this.preferences.get(key);
    return pref ? pref.value : undefined;
  }
  
  merge(operation) {
    if (operation.type === 'set') {
      const existing = this.preferences.get(operation.key);
      
      if (!existing || 
          operation.timestamp > existing.timestamp ||
          (operation.timestamp === existing.timestamp && 
           operation.userId > existing.userId)) {
        this.preferences.set(operation.key, {
          value: operation.value,
          timestamp: operation.timestamp,
          userId: operation.userId
        });
      }
    }
  }
  
  toJSON() {
    const obj = {};
    for (let [key, pref] of this.preferences) {
      obj[key] = pref;
    }
    return obj;
  }
}

// Usage
const prefs1 = new UserPreferences('device1');
const prefs2 = new UserPreferences('device2');

// Device 1 sets theme
const op1 = prefs1.set('theme', 'dark');

// Device 2 sets theme (concurrent)
const op2 = prefs2.set('theme', 'light');

// Sync
prefs1.merge(op2);
prefs2.merge(op1);

// Both converge to same value (latest timestamp wins)
console.log(prefs1.get('theme')); // 'light' (if op2 timestamp > op1)
console.log(prefs2.get('theme')); // 'light'
```

## OT Implementation Examples

### 1. Simple Text Editor (OT)

```javascript
class OTTextEditor {
  constructor(clientId) {
    this.clientId = clientId;
    this.text = "";
    this.version = 0;
    this.pendingOps = [];
    this.opCounter = 0;
  }
  
  // Local edit
  insert(position, char) {
    // Apply locally immediately
    this.text = this.text.slice(0, position) + char + this.text.slice(position);
    
    // Create operation
    const op = {
      id: `${this.clientId}-${this.opCounter++}`,
      type: 'insert',
      position,
      char,
      baseVersion: this.version
    };
    
    // Add to pending
    this.pendingOps.push(op);
    
    // Send to server
    return op;
  }
  
  delete(position, length = 1) {
    this.text = this.text.slice(0, position) + this.text.slice(position + length);
    
    const op = {
      id: `${this.clientId}-${this.opCounter++}`,
      type: 'delete',
      position,
      length,
      baseVersion: this.version
    };
    
    this.pendingOps.push(op);
    return op;
  }
  
  // Receive operation from server
  receiveFromServer(serverOp) {
    if (this.isMyOp(serverOp)) {
      // My operation acknowledged
      this.pendingOps.shift();
      this.version = serverOp.version;
    } else {
      // Someone else's operation
      if (this.pendingOps.length > 0) {
        // Transform server op against pending ops
        let transformedOp = serverOp;
        for (let pending of this.pendingOps) {
          transformedOp = this.transform(transformedOp, pending);
        }
        
        // Apply transformed op
        this.applyOp(transformedOp);
        
        // Transform pending ops against server op
        this.pendingOps = this.pendingOps.map(pending => 
          this.transform(pending, serverOp)
        );
      } else {
        // No pending ops, apply directly
        this.applyOp(serverOp);
      }
      
      this.version = serverOp.version;
    }
  }
  
  transform(op1, op2) {
    if (op1.type === 'insert' && op2.type === 'insert') {
      if (op2.position < op1.position) {
        return {...op1, position: op1.position + 1};
      }
      if (op2.position === op1.position) {
        // Tie-break by client ID
        if (op2.id < op1.id) {
          return {...op1, position: op1.position + 1};
        }
      }
    }
    
    if (op1.type === 'insert' && op2.type === 'delete') {
      if (op2.position < op1.position) {
        return {...op1, position: op1.position - op2.length};
      }
    }
    
    if (op1.type === 'delete' && op2.type === 'insert') {
      if (op2.position <= op1.position) {
        return {...op1, position: op1.position + 1};
      }
    }
    
    if (op1.type === 'delete' && op2.type === 'delete') {
      if (op2.position < op1.position) {
        return {...op1, position: op1.position - op2.length};
      }
    }
    
    return op1;
  }
  
  applyOp(op) {
    if (op.type === 'insert') {
      this.text = this.text.slice(0, op.position) + 
                  op.char + 
                  this.text.slice(op.position);
    } else if (op.type === 'delete') {
      this.text = this.text.slice(0, op.position) + 
                  this.text.slice(op.position + op.length);
    }
  }
  
  isMyOp(serverOp) {
    return this.pendingOps.length > 0 && 
           this.pendingOps[0].id === serverOp.id;
  }
  
  getText() {
    return this.text;
  }
}

// Usage
const editor1 = new OTTextEditor('client1');
const editor2 = new OTTextEditor('client2');

// Both start with "abc"
editor1.text = "abc";
editor2.text = "abc";

// Client 1 inserts "X" at position 1
const op1 = editor1.insert(1, 'X');

// Client 2 inserts "Y" at position 2 (concurrent)
const op2 = editor2.insert(2, 'Y');

// Simulate server broadcasting
// (In real app, server would transform and broadcast)
editor2.receiveFromServer({...op1, version: 1});
editor1.receiveFromServer({...op2, version: 2});

console.log(editor1.getText()); // "aXbYc"
console.log(editor2.getText()); // "aXbYc"
```

### 2. OT Server

```javascript
class OTServer {
  constructor() {
    this.document = "";
    this.version = 0;
    this.history = [];
    this.clients = new Map();
  }
  
  receiveOperation(clientOp) {
    if (clientOp.baseVersion === this.version) {
      // No transformation needed
      this.applyDirectly(clientOp);
    } else {
      // Transform against concurrent operations
      this.transformAndApply(clientOp);
    }
  }
  
  applyDirectly(op) {
    this.applyOp(op);
    this.version++;
    this.history.push(op);
    
    // Broadcast to all clients
    this.broadcast({...op, version: this.version});
  }
  
  transformAndApply(clientOp) {
    // Get concurrent operations
    const concurrentOps = this.history.slice(clientOp.baseVersion);
    
    // Transform client op against each concurrent op
    let transformedOp = clientOp;
    for (let serverOp of concurrentOps) {
      transformedOp = this.transform(transformedOp, serverOp);
    }
    
    // Apply and broadcast
    this.applyOp(transformedOp);
    this.version++;
    this.history.push(transformedOp);
    
    this.broadcast({...transformedOp, version: this.version});
  }
  
  applyOp(op) {
    if (op.type === 'insert') {
      this.document = this.document.slice(0, op.position) + 
                      op.char + 
                      this.document.slice(op.position);
    } else if (op.type === 'delete') {
      this.document = this.document.slice(0, op.position) + 
                      this.document.slice(op.position + op.length);
    }
  }
  
  transform(op1, op2) {
    // Same transform logic as client
    // (See OTTextEditor.transform above)
  }
  
  broadcast(op) {
    for (let client of this.clients.values()) {
      client.send(op);
    }
  }
}
```

## Best Practices

### CRDT Best Practices

1. **Use unique IDs for all operations**
```javascript
const uniqueId = `${nodeId}-${timestamp}-${counter}`;
```

2. **Implement proper merge logic**
```javascript
merge(other) {
  // Always use deterministic merge
  // Example: max for counters, union for sets
}
```

3. **Handle tombstones for deletes**
```javascript
// Don't actually delete, mark as deleted
{id: 'item1', deleted: true}
```

4. **Batch operations when possible**
```javascript
const operations = [];
// Collect operations
operations.push(op1, op2, op3);
// Send batch
sendBatch(operations);
```

5. **Implement garbage collection**
```javascript
// Periodically clean up old tombstones
if (item.deleted && item.deletedAt < Date.now() - 30 * 24 * 60 * 60 * 1000) {
  // Remove after 30 days
}
```

### OT Best Practices

1. **Always track version numbers**
```javascript
const op = {
  ...operation,
  baseVersion: this.currentVersion
};
```

2. **Implement operation buffering**
```javascript
// Buffer operations for 50ms
setTimeout(() => {
  this.sendBatch(this.buffer);
}, 50);
```

3. **Handle network failures gracefully**
```javascript
if (!this.isConnected) {
  this.queueOperation(op);
  this.reconnect();
}
```

4. **Use operation IDs for deduplication**
```javascript
const opId = `${clientId}-${timestamp}-${random()}`;
```

5. **Implement proper cleanup**
```javascript
// Clean up old history periodically
if (this.history.length > 1000) {
  this.history = this.history.slice(-500);
}
```

## Common Pitfalls

### CRDT Pitfalls

❌ **Not using unique IDs**
```javascript
// Bad
add(item) {
  this.items.add(item);
}

// Good
add(item) {
  const uniqueId = generateUniqueId();
  this.items.set(item, uniqueId);
}
```

❌ **Forgetting to handle concurrent operations**
```javascript
// Bad
remove(item) {
  this.items.delete(item);
}

// Good
remove(item) {
  const ids = this.items.get(item);
  return {type: 'remove', item, ids};
}
```

### OT Pitfalls

❌ **Not transforming against pending operations**
```javascript
// Bad
receiveFromServer(op) {
  this.applyOp(op);
}

// Good
receiveFromServer(op) {
  let transformed = op;
  for (let pending of this.pendingOps) {
    transformed = this.transform(transformed, pending);
  }
  this.applyOp(transformed);
}
```

❌ **Incorrect transformation logic**
```javascript
// Bad
if (op2.position < op1.position) {
  return op1; // Forgot to shift!
}

// Good
if (op2.position < op1.position) {
  return {...op1, position: op1.position + op2.length};
}
```

## Testing Strategies

### CRDT Testing

```javascript
describe('GCounter', () => {
  it('should converge after concurrent increments', () => {
    const node1 = new GCounter('node1');
    const node2 = new GCounter('node2');
    
    node1.increment();
    node2.increment();
    node2.increment();
    
    node1.merge(node2);
    node2.merge(node1);
    
    expect(node1.value()).toBe(3);
    expect(node2.value()).toBe(3);
  });
  
  it('should be commutative', () => {
    const node1 = new GCounter('node1');
    const node2 = new GCounter('node2');
    
    node1.increment();
    node2.increment();
    
    // Merge in different orders
    const test1 = new GCounter('test1');
    test1.merge(node1);
    test1.merge(node2);
    
    const test2 = new GCounter('test2');
    test2.merge(node2);
    test2.merge(node1);
    
    expect(test1.value()).toBe(test2.value());
  });
});
```

### OT Testing

```javascript
describe('OT Transform', () => {
  it('should transform concurrent inserts correctly', () => {
    const op1 = {type: 'insert', position: 1, char: 'X'};
    const op2 = {type: 'insert', position: 2, char: 'Y'};
    
    const transformed = transform(op2, op1);
    
    expect(transformed.position).toBe(3);
  });
  
  it('should satisfy TP2 property', () => {
    const op1 = {type: 'insert', position: 1, char: 'X'};
    const op2 = {type: 'insert', position: 2, char: 'Y'};
    
    // transform(transform(op1, op2), op2') === transform(op1, transform(op2, op2'))
    const t1 = transform(transform(op1, op2), transform(op2, op1));
    const t2 = transform(op1, transform(op2, transform(op2, op1)));
    
    expect(t1).toEqual(t2);
  });
});
```

## Performance Optimization

### CRDT Optimization

```javascript
// Use delta-state instead of full state
class DeltaCounter {
  getDelta() {
    // Return only changes since last sync
    return {
      [this.nodeId]: this.counts[this.nodeId]
    };
  }
  
  mergeDelta(delta) {
    for (let [node, count] of Object.entries(delta)) {
      this.counts[node] = Math.max(this.counts[node] || 0, count);
    }
  }
}
```

### OT Optimization

```javascript
// Batch operations
class BatchedOTClient {
  constructor() {
    this.buffer = [];
    this.batchTimer = null;
  }
  
  localEdit(op) {
    this.buffer.push(op);
    
    if (!this.batchTimer) {
      this.batchTimer = setTimeout(() => {
        this.sendBatch(this.buffer);
        this.buffer = [];
        this.batchTimer = null;
      }, 50);
    }
  }
}
```

## Summary

- **CRDTs**: Focus on merge logic and unique IDs
- **OT**: Focus on transformation correctness and version tracking
- **Testing**: Test commutativity for CRDTs, TP properties for OT
- **Optimization**: Use deltas for CRDTs, batching for OT
- **Pitfalls**: Unique IDs for CRDTs, proper transformation for OT
