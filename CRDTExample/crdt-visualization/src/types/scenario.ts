export interface NodeState {
  nodeId: string
  counts: Record<string, number>
  operationHistory: Operation[]
}

export interface StateSnapshot {
  counts: Record<string, number>
  timestamp: number
}

export interface Change {
  nodeId: string
  before: number
  after: number
}

export interface Operation {
  id: string
  type: 'increment' | 'merge'
  nodeId: string
  timestamp: number
  beforeState: StateSnapshot
  afterState: StateSnapshot
  changes: Change[]
  description: string
  visual: {
    color: string
    duration: number
    highlightNodes: string[]
  }
}

export interface Message {
  id: string
  from: string
  to: string
  operation: Operation
  sentAt: number
  receivedAt: number | null
  status: 'pending' | 'in-transit' | 'delivered'
}

export interface Scenario {
  id: string
  title: string
  description: string
  operations: Operation[]
  initialState: Record<string, Record<string, number>>
  learningObjectives: string[]
  keyConcepts: string[]
  expectedFinalState: Record<string, Record<string, number>>
}
