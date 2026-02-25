import type { NodeId, OperationId, GCounterState, Operation, StateSnapshot } from '../types/crdt'

/**
 * G-Counter (Grow-only Counter) CRDT implementation.
 * Supports increment and merge operations with full operation history tracking.
 */
export class GCounter {
  private nodeId: NodeId
  private counts: Record<NodeId, number>
  private operationHistory: Operation[]
  private counter: number

  constructor(nodeId: NodeId) {
    this.nodeId = nodeId
    this.counts = { [nodeId]: 0 }
    this.operationHistory = []
    this.counter = 0
  }

  /**
   * Increment this node's counter by 1.
   * Captures state before and after, records operation in history.
   */
  increment(): Operation {
    const beforeState = this.captureStateSnapshot('before-increment')
    
    this.counts[this.nodeId] = (this.counts[this.nodeId] || 0) + 1
    
    const afterState = this.captureStateSnapshot('after-increment')
    const operationId = this.generateOperationId()
    
    const operation: Operation = {
      id: operationId,
      type: 'increment',
      nodeId: this.nodeId,
      timestamp: Date.now(),
      beforeState,
      afterState
    }
    
    this.operationHistory.push(operation)
    return operation
  }

  /**
   * Merge another G-Counter state into this one.
   * Takes maximum value for each node position.
   */
  merge(other: GCounterState): Operation {
    const beforeState = this.captureStateSnapshot('before-merge')
    
    // Apply max for each node
    for (const nodeId in other.counts) {
      const otherCount = other.counts[nodeId]
      const currentCount = this.counts[nodeId] || 0
      this.counts[nodeId] = Math.max(currentCount, otherCount)
    }
    
    const afterState = this.captureStateSnapshot('after-merge')
    const operationId = this.generateOperationId()
    
    const operation: Operation = {
      id: operationId,
      type: 'merge',
      nodeId: this.nodeId,
      timestamp: Date.now(),
      beforeState,
      afterState
    }
    
    this.operationHistory.push(operation)
    return operation
  }

  /**
   * Get the total counter value (sum of all node counts).
   */
  getValue(): number {
    return Object.values(this.counts).reduce((sum, count) => sum + count, 0)
  }

  /**
   * Get the current state of this G-Counter.
   */
  getState(): GCounterState {
    return {
      counts: { ...this.counts }
    }
  }

  /**
   * Get the complete operation history.
   */
  getOperationHistory(): Operation[] {
    return [...this.operationHistory]
  }

  /**
   * Generate a unique operation ID.
   * Format: ${nodeId}-${timestamp}-${counter}
   */
  private generateOperationId(): OperationId {
    const timestamp = Date.now()
    const id = `${this.nodeId}-${timestamp}-${this.counter}`
    this.counter++
    return id
  }

  /**
   * Capture a snapshot of the current state.
   */
  private captureStateSnapshot(operationId: string): StateSnapshot {
    return {
      state: { counts: { ...this.counts } },
      timestamp: Date.now(),
      operationId
    }
  }
}
