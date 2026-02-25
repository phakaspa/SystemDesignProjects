/**
 * Unique identifier for a node in the distributed system.
 * Each node has a unique ID used to track operations and state.
 */
export type NodeId = string

/**
 * Unix timestamp in milliseconds.
 * Used to track when operations occur.
 */
export type Timestamp = number

/**
 * Unique identifier for an operation.
 * Format: `${nodeId}-${timestamp}-${counter}`
 * Example: "node1-1674567890-42"
 */
export type OperationId = string

/**
 * Metadata for a CRDT operation.
 * Contains essential information about when and where an operation occurred.
 */
export interface OperationMetadata {
  /** Unique operation identifier */
  id: OperationId
  /** Type of operation (e.g., "increment", "merge") */
  type: string
  /** Node that performed the operation */
  nodeId: NodeId
  /** When the operation occurred */
  timestamp: Timestamp
}

/**
 * Snapshot of CRDT state at a specific point in time.
 * Used for playback and visualization of state changes.
 */
export interface StateSnapshot {
  /** The state data (structure depends on CRDT type) */
  state: unknown
  /** When this snapshot was captured */
  timestamp: Timestamp
  /** Operation that resulted in this state */
  operationId: OperationId
}

/**
 * State structure for G-Counter CRDT.
 * Maps each node ID to its local counter value.
 */
export type GCounterState = {
  counts: Record<NodeId, number>
}

/**
 * Complete operation record with before/after state snapshots.
 * Extends OperationMetadata with state change information.
 */
export interface Operation extends OperationMetadata {
  /** State before the operation */
  beforeState: StateSnapshot
  /** State after the operation */
  afterState: StateSnapshot
}
