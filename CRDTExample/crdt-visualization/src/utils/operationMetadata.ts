import type { Operation } from '../types/crdt'
import type { ExtendedOperationMetadata } from '../types/message'
import { NODE_COLORS, MESSAGE_SIZE, ANIMATION_DURATIONS } from './constants'

/**
 * Get consistent color for a node.
 * Returns default gray for unknown nodes.
 */
export function getNodeColor(nodeId: string): string {
  return NODE_COLORS[nodeId as keyof typeof NODE_COLORS] || '#9E9E9E'
}

/**
 * Format operation into human-readable description.
 */
export function formatOperationDescription(operation: Operation): string {
  const { nodeId, type } = operation
  
  if (type === 'increment') {
    return `${nodeId} incremented counter`
  }
  
  if (type === 'merge') {
    return `${nodeId} merged state`
  }
  
  return `${nodeId} performed ${type}`
}

/**
 * Enrich operation with visual metadata and educational information.
 */
export function enrichOperation(operation: Operation): ExtendedOperationMetadata {
  const color = getNodeColor(operation.nodeId)
  const description = formatOperationDescription(operation)
  
  return {
    id: operation.id,
    type: operation.type,
    nodeId: operation.nodeId,
    timestamp: operation.timestamp,
    visual: {
      color,
      label: `${operation.nodeId} - ${operation.type}`,
      description,
      animationDuration: operation.type === 'merge' 
        ? ANIMATION_DURATIONS.merge 
        : ANIMATION_DURATIONS.operation,
      highlightNodes: [operation.nodeId]
    },
    messageSize: MESSAGE_SIZE.CRDT_OPERATION
  }
}

