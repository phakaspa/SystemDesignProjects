import type { NodeId, Timestamp, Operation } from './crdt'

/**
 * Visual metadata for animating operations and messages.
 * Contains properties needed for visualization layer.
 */
export interface VisualMetadata {
  /** Animation duration in milliseconds */
  animationDuration: number
  /** Color for visual representation (hex code) */
  color: string
  /** SVG path or route for message animation */
  path: string
}

/**
 * Message envelope wrapping CRDT operations for transmission.
 * Tracks message lifecycle from creation to delivery.
 */
export interface MessageEnvelope {
  /** Unique message identifier */
  messageId: string
  /** Source node ID */
  from: NodeId
  /** Destination node ID */
  to: NodeId
  /** Timestamp when message was sent */
  sentAt: Timestamp
  /** Timestamp when message was received (null if not yet received) */
  receivedAt: Timestamp | null
  /** Current message status */
  status: 'pending' | 'in-transit' | 'delivered'
  /** The CRDT operation being transmitted */
  payload: Operation
  /** Visual properties for animation */
  visualMetadata: VisualMetadata
}

/**
 * Extended operation metadata with visualization properties.
 * Enriches base operations with visual and educational information.
 */
export interface ExtendedOperationMetadata {
  /** Unique operation identifier */
  id: string
  /** Operation type (e.g., 'increment', 'merge') */
  type: string
  /** Node that performed the operation */
  nodeId: NodeId
  /** When the operation occurred */
  timestamp: Timestamp
  /** Visual properties for rendering */
  visual: {
    /** Node color (hex code) */
    color: string
    /** Human-readable label */
    label: string
    /** Detailed description */
    description: string
    /** Animation duration in milliseconds */
    animationDuration: number
    /** Node IDs to highlight during animation */
    highlightNodes: NodeId[]
  }
  /** Estimated message size in bytes (~150 for CRDT operations) */
  messageSize: number
}
