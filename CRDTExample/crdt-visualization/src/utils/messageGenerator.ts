import type { NodeId, OperationId, Operation } from '../types/crdt'
import type { MessageEnvelope } from '../types/message'
import { MESSAGE_SIZE, ANIMATION_DURATIONS, NODE_COLORS } from './constants'

/**
 * Generate a unique operation ID.
 * Format: ${nodeId}-${timestamp}-${counter}
 */
export function generateOperationId(nodeId: NodeId, counter: number): OperationId {
  const timestamp = Date.now()
  return `${nodeId}-${timestamp}-${counter}`
}

/**
 * Create a message envelope wrapping an operation.
 * Sets initial status to 'pending' and receivedAt to null.
 */
export function createMessage(
  from: NodeId,
  to: NodeId,
  operation: Operation
): MessageEnvelope {
  return {
    messageId: `msg-${from}-${to}-${Date.now()}`,
    from,
    to,
    sentAt: Date.now(),
    receivedAt: null,
    status: 'pending',
    payload: operation,
    visualMetadata: {
      animationDuration: ANIMATION_DURATIONS.messageTravel,
      color: NODE_COLORS[from as keyof typeof NODE_COLORS] || '#9E9E9E',
      path: `${from}-to-${to}`
    }
  }
}

/**
 * Calculate estimated message size for an operation.
 * Returns ~150 bytes for CRDT operations.
 */
export function calculateMessageSize(_operation: Operation): number {
  return MESSAGE_SIZE.CRDT_OPERATION
}

