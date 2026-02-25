import { describe, test, expect } from 'vitest'
import { enrichOperation, getNodeColor, formatOperationDescription } from './operationMetadata'
import type { Operation } from '../types/crdt'

describe('operationMetadata', () => {
  describe('getNodeColor', () => {
    test('returns consistent color for node1', () => {
      expect(getNodeColor('node1')).toBe('#4CAF50')
    })

    test('returns consistent color for node2', () => {
      expect(getNodeColor('node2')).toBe('#2196F3')
    })

    test('returns consistent color for node3', () => {
      expect(getNodeColor('node3')).toBe('#FF9800')
    })

    test('returns default color for unknown node', () => {
      expect(getNodeColor('node99')).toBe('#9E9E9E')
    })
  })

  describe('formatOperationDescription', () => {
    test('formats increment operation', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const description = formatOperationDescription(operation)
      expect(description).toContain('node1')
      expect(description).toContain('increment')
    })

    test('formats merge operation', () => {
      const operation: Operation = {
        id: 'node2-456-1',
        type: 'merge',
        nodeId: 'node2',
        timestamp: 456,
        beforeState: { state: { counts: {} }, timestamp: 456, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 456, operationId: 'after' }
      }

      const description = formatOperationDescription(operation)
      expect(description).toContain('node2')
      expect(description).toContain('merge')
    })
  })

  describe('enrichOperation', () => {
    test('adds visual metadata to operation', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const enriched = enrichOperation(operation)

      expect(enriched.visual).toBeDefined()
      expect(enriched.visual.color).toBe('#4CAF50')
      expect(enriched.visual.label).toBeDefined()
      expect(enriched.visual.description).toBeDefined()
      expect(enriched.visual.animationDuration).toBeGreaterThan(0)
      expect(enriched.visual.highlightNodes).toContain('node1')
    })

    test('includes message size', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const enriched = enrichOperation(operation)
      expect(enriched.messageSize).toBe(150)
    })
  })
})
