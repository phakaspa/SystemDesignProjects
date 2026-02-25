import type { Scenario } from '../types/scenario'

export const basicScenario: Scenario = {
  id: 'basic',
  title: 'Basic Operations',
  description: 'Independent increments then merge — demonstrates basic G-Counter behavior',
  initialState: { A: { A: 0, B: 0, C: 0 }, B: { A: 0, B: 0, C: 0 }, C: { A: 0, B: 0, C: 0 } },
  operations: [
    { id: 'A-1000-1', type: 'increment', nodeId: 'A', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 5, B: 0, C: 0 }, timestamp: 1000 }, changes: [{ nodeId: 'A', before: 0, after: 5 }], description: 'Node A increments its counter by 5', visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] } },
    { id: 'B-2000-1', type: 'increment', nodeId: 'B', timestamp: 2000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 2000 }, afterState: { counts: { A: 0, B: 3, C: 0 }, timestamp: 2000 }, changes: [{ nodeId: 'B', before: 0, after: 3 }], description: 'Node B increments its counter by 3', visual: { color: '#2196F3', duration: 1000, highlightNodes: ['B'] } },
    { id: 'C-3000-1', type: 'increment', nodeId: 'C', timestamp: 3000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 3000 }, afterState: { counts: { A: 0, B: 0, C: 2 }, timestamp: 3000 }, changes: [{ nodeId: 'C', before: 0, after: 2 }], description: 'Node C increments its counter by 2', visual: { color: '#FF9800', duration: 1000, highlightNodes: ['C'] } },
    { id: 'A-4000-2', type: 'merge', nodeId: 'A', timestamp: 4000, beforeState: { counts: { A: 5, B: 0, C: 0 }, timestamp: 4000 }, afterState: { counts: { A: 5, B: 3, C: 0 }, timestamp: 4000 }, changes: [{ nodeId: 'B', before: 0, after: 3 }], description: 'Node A merges state from Node B', visual: { color: '#4CAF50', duration: 1500, highlightNodes: ['A', 'B'] } },
    { id: 'B-5000-2', type: 'merge', nodeId: 'B', timestamp: 5000, beforeState: { counts: { A: 0, B: 3, C: 0 }, timestamp: 5000 }, afterState: { counts: { A: 5, B: 3, C: 2 }, timestamp: 5000 }, changes: [{ nodeId: 'A', before: 0, after: 5 }, { nodeId: 'C', before: 0, after: 2 }], description: 'Node B merges state from Nodes A and C', visual: { color: '#2196F3', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
    { id: 'C-6000-2', type: 'merge', nodeId: 'C', timestamp: 6000, beforeState: { counts: { A: 0, B: 0, C: 2 }, timestamp: 6000 }, afterState: { counts: { A: 5, B: 3, C: 2 }, timestamp: 6000 }, changes: [{ nodeId: 'A', before: 0, after: 5 }, { nodeId: 'B', before: 0, after: 3 }], description: 'Node C merges state from Nodes A and B — all nodes converged', visual: { color: '#FF9800', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
  ],
  learningObjectives: ['Understand how G-Counter maintains per-node counts', 'Observe merge operations taking maximum values', 'See eventual consistency in action', 'Learn about commutative merge operations'],
  keyConcepts: ['Increment-only counter', 'Per-node state tracking', 'Merge by taking maximum', 'Eventual consistency'],
  expectedFinalState: { A: { A: 5, B: 3, C: 2 }, B: { A: 5, B: 3, C: 2 }, C: { A: 5, B: 3, C: 2 } },
}

export const concurrentScenario: Scenario = {
  id: 'concurrent',
  title: 'Concurrent Operations',
  description: 'All nodes increment simultaneously, then merge — shows commutativity',
  initialState: { A: { A: 0, B: 0, C: 0 }, B: { A: 0, B: 0, C: 0 }, C: { A: 0, B: 0, C: 0 } },
  operations: [
    { id: 'A-1000-1', type: 'increment', nodeId: 'A', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 3, B: 0, C: 0 }, timestamp: 1000 }, changes: [{ nodeId: 'A', before: 0, after: 3 }], description: 'Node A increments by 3 (concurrent with B and C)', visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] } },
    { id: 'B-1000-1', type: 'increment', nodeId: 'B', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 0, B: 7, C: 0 }, timestamp: 1000 }, changes: [{ nodeId: 'B', before: 0, after: 7 }], description: 'Node B increments by 7 (concurrent with A and C)', visual: { color: '#2196F3', duration: 1000, highlightNodes: ['B'] } },
    { id: 'C-1000-1', type: 'increment', nodeId: 'C', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 0, B: 0, C: 2 }, timestamp: 1000 }, changes: [{ nodeId: 'C', before: 0, after: 2 }], description: 'Node C increments by 2 (concurrent with A and B)', visual: { color: '#FF9800', duration: 1000, highlightNodes: ['C'] } },
    { id: 'A-2000-2', type: 'merge', nodeId: 'A', timestamp: 2000, beforeState: { counts: { A: 3, B: 0, C: 0 }, timestamp: 2000 }, afterState: { counts: { A: 3, B: 7, C: 2 }, timestamp: 2000 }, changes: [{ nodeId: 'B', before: 0, after: 7 }, { nodeId: 'C', before: 0, after: 2 }], description: 'Node A merges from B and C — gets full state', visual: { color: '#4CAF50', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
    { id: 'B-3000-2', type: 'merge', nodeId: 'B', timestamp: 3000, beforeState: { counts: { A: 0, B: 7, C: 0 }, timestamp: 3000 }, afterState: { counts: { A: 3, B: 7, C: 2 }, timestamp: 3000 }, changes: [{ nodeId: 'A', before: 0, after: 3 }, { nodeId: 'C', before: 0, after: 2 }], description: 'Node B merges from A and C — converges', visual: { color: '#2196F3', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
    { id: 'C-4000-2', type: 'merge', nodeId: 'C', timestamp: 4000, beforeState: { counts: { A: 0, B: 0, C: 2 }, timestamp: 4000 }, afterState: { counts: { A: 3, B: 7, C: 2 }, timestamp: 4000 }, changes: [{ nodeId: 'A', before: 0, after: 3 }, { nodeId: 'B', before: 0, after: 7 }], description: 'Node C merges from A and B — all converged', visual: { color: '#FF9800', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
  ],
  learningObjectives: ['See how concurrent operations are handled without conflicts', 'Observe that merge order does not affect final state', 'Understand commutativity in practice'],
  keyConcepts: ['Concurrent operations', 'No conflicts', 'Commutativity', 'Order independence'],
  expectedFinalState: { A: { A: 3, B: 7, C: 2 }, B: { A: 3, B: 7, C: 2 }, C: { A: 3, B: 7, C: 2 } },
}

export const chainScenario: Scenario = {
  id: 'chain',
  title: 'Chain Merging',
  description: 'State propagates A→B→C through transitive merges',
  initialState: { A: { A: 0, B: 0, C: 0 }, B: { A: 0, B: 0, C: 0 }, C: { A: 0, B: 0, C: 0 } },
  operations: [
    { id: 'A-1000-1', type: 'increment', nodeId: 'A', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 4, B: 0, C: 0 }, timestamp: 1000 }, changes: [{ nodeId: 'A', before: 0, after: 4 }], description: 'Node A increments by 4', visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] } },
    { id: 'B-2000-1', type: 'increment', nodeId: 'B', timestamp: 2000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 2000 }, afterState: { counts: { A: 0, B: 2, C: 0 }, timestamp: 2000 }, changes: [{ nodeId: 'B', before: 0, after: 2 }], description: 'Node B increments by 2', visual: { color: '#2196F3', duration: 1000, highlightNodes: ['B'] } },
    { id: 'B-3000-2', type: 'merge', nodeId: 'B', timestamp: 3000, beforeState: { counts: { A: 0, B: 2, C: 0 }, timestamp: 3000 }, afterState: { counts: { A: 4, B: 2, C: 0 }, timestamp: 3000 }, changes: [{ nodeId: 'A', before: 0, after: 4 }], description: 'Node B merges from A — B now has A\'s state', visual: { color: '#2196F3', duration: 1500, highlightNodes: ['A', 'B'] } },
    { id: 'C-4000-1', type: 'increment', nodeId: 'C', timestamp: 4000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 4000 }, afterState: { counts: { A: 0, B: 0, C: 1 }, timestamp: 4000 }, changes: [{ nodeId: 'C', before: 0, after: 1 }], description: 'Node C increments by 1', visual: { color: '#FF9800', duration: 1000, highlightNodes: ['C'] } },
    { id: 'C-5000-2', type: 'merge', nodeId: 'C', timestamp: 5000, beforeState: { counts: { A: 0, B: 0, C: 1 }, timestamp: 5000 }, afterState: { counts: { A: 4, B: 2, C: 1 }, timestamp: 5000 }, changes: [{ nodeId: 'A', before: 0, after: 4 }, { nodeId: 'B', before: 0, after: 2 }], description: 'Node C merges from B — gets A\'s state transitively!', visual: { color: '#FF9800', duration: 1500, highlightNodes: ['B', 'C'] } },
    { id: 'A-6000-2', type: 'merge', nodeId: 'A', timestamp: 6000, beforeState: { counts: { A: 4, B: 0, C: 0 }, timestamp: 6000 }, afterState: { counts: { A: 4, B: 2, C: 1 }, timestamp: 6000 }, changes: [{ nodeId: 'B', before: 0, after: 2 }, { nodeId: 'C', before: 0, after: 1 }], description: 'Node A merges from C — all converged via chain', visual: { color: '#4CAF50', duration: 1500, highlightNodes: ['A', 'C'] } },
  ],
  learningObjectives: ['Understand transitive state propagation', 'See how merging from one node carries others\' state', 'Observe convergence through indirect communication'],
  keyConcepts: ['Transitive merging', 'Indirect propagation', 'State carries forward', 'Eventual convergence'],
  expectedFinalState: { A: { A: 4, B: 2, C: 1 }, B: { A: 4, B: 2, C: 0 }, C: { A: 4, B: 2, C: 1 } },
}

export const partitionScenario: Scenario = {
  id: 'partition',
  title: 'Network Partition',
  description: 'Nodes operate offline during a partition, then reconnect and merge',
  initialState: { A: { A: 0, B: 0, C: 0 }, B: { A: 0, B: 0, C: 0 }, C: { A: 0, B: 0, C: 0 } },
  operations: [
    { id: 'A-1000-1', type: 'increment', nodeId: 'A', timestamp: 1000, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 }, afterState: { counts: { A: 3, B: 0, C: 0 }, timestamp: 1000 }, changes: [{ nodeId: 'A', before: 0, after: 3 }], description: 'Node A increments by 3 (offline — partitioned)', visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] } },
    { id: 'A-2000-2', type: 'increment', nodeId: 'A', timestamp: 2000, beforeState: { counts: { A: 3, B: 0, C: 0 }, timestamp: 2000 }, afterState: { counts: { A: 6, B: 0, C: 0 }, timestamp: 2000 }, changes: [{ nodeId: 'A', before: 3, after: 6 }], description: 'Node A increments again by 3 (still offline)', visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] } },
    { id: 'B-1500-1', type: 'increment', nodeId: 'B', timestamp: 1500, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1500 }, afterState: { counts: { A: 0, B: 5, C: 0 }, timestamp: 1500 }, changes: [{ nodeId: 'B', before: 0, after: 5 }], description: 'Node B increments by 5 (offline — partitioned)', visual: { color: '#2196F3', duration: 1000, highlightNodes: ['B'] } },
    { id: 'C-1500-1', type: 'increment', nodeId: 'C', timestamp: 1500, beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1500 }, afterState: { counts: { A: 0, B: 0, C: 4 }, timestamp: 1500 }, changes: [{ nodeId: 'C', before: 0, after: 4 }], description: 'Node C increments by 4 (offline — partitioned)', visual: { color: '#FF9800', duration: 1000, highlightNodes: ['C'] } },
    { id: 'A-5000-3', type: 'merge', nodeId: 'A', timestamp: 5000, beforeState: { counts: { A: 6, B: 0, C: 0 }, timestamp: 5000 }, afterState: { counts: { A: 6, B: 5, C: 4 }, timestamp: 5000 }, changes: [{ nodeId: 'B', before: 0, after: 5 }, { nodeId: 'C', before: 0, after: 4 }], description: 'Partition healed! Node A merges from B and C', visual: { color: '#4CAF50', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
    { id: 'B-6000-3', type: 'merge', nodeId: 'B', timestamp: 6000, beforeState: { counts: { A: 0, B: 5, C: 0 }, timestamp: 6000 }, afterState: { counts: { A: 6, B: 5, C: 4 }, timestamp: 6000 }, changes: [{ nodeId: 'A', before: 0, after: 6 }, { nodeId: 'C', before: 0, after: 4 }], description: 'Node B merges — gets all offline updates', visual: { color: '#2196F3', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
    { id: 'C-7000-3', type: 'merge', nodeId: 'C', timestamp: 7000, beforeState: { counts: { A: 0, B: 0, C: 4 }, timestamp: 7000 }, afterState: { counts: { A: 6, B: 5, C: 4 }, timestamp: 7000 }, changes: [{ nodeId: 'A', before: 0, after: 6 }, { nodeId: 'B', before: 0, after: 5 }], description: 'Node C merges — all converged after partition heals', visual: { color: '#FF9800', duration: 1500, highlightNodes: ['A', 'B', 'C'] } },
  ],
  learningObjectives: ['See how CRDTs handle network partitions gracefully', 'Observe that offline operations are preserved', 'Understand automatic convergence on reconnection'],
  keyConcepts: ['Network partition tolerance', 'Offline operation', 'Automatic reconciliation', 'No data loss'],
  expectedFinalState: { A: { A: 6, B: 5, C: 4 }, B: { A: 6, B: 5, C: 4 }, C: { A: 6, B: 5, C: 4 } },
}

export const allScenarios: Scenario[] = [basicScenario, concurrentScenario, chainScenario, partitionScenario]
