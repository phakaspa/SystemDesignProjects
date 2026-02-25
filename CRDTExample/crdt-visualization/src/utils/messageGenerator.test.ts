import { describe, test, expect } from 'vitest'
import { generateOperationId, createMessage, calculateMessageSize } from './messageGenerator'
import type { Operation } from '../types/crdt'

describe('messageGenerator', () => {
  describe('generateOperationId', () => {
    test('follows format nodeId-timestamp-counter', () => {
      const id = generateOperationId('node1', 42)
      expect(id).toMatch(/^node1-\d+-42$/)
    })

    test('includes timestamp', () => {
      const before = Date.now()
      const id = generateOperationId('node2', 0)
      const after = Date.now()
      
      const parts = id.split('-')
      const timestamp = parseInt(parts[1])
      expect(timestamp).toBeGreaterThanOrEqual(before)
      expect(timestamp).toBeLessThanOrEqual(after)
    })

    test('uses provided counter', () => {
      const id = generateOperationId('node3', 99)
      expect(id).toMatch(/-99$/)
    })
  })

  describe('createMessage', () => {
    test('creates message envelope with all required fields', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const message = createMessage('node1', 'node2', operation)

      expect(message.messageId).toBeDefined()
      expect(message.from).toBe('node1')
      expect(message.to).toBe('node2')
      expect(message.sentAt).toBeGreaterThan(0)
      expect(message.receivedAt).toBeNull()
      expect(message.status).toBe('pending')
      expect(message.payload).toBe(operation)
      expect(message.visualMetadata).toBeDefined()
    })

    test('sets status to pending', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const message = createMessage('node1', 'node2', operation)
      expect(message.status).toBe('pending')
    })

    test('sets receivedAt to null', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const message = createMessage('node1', 'node2', operation)
      expect(message.receivedAt).toBeNull()
    })
  })

  describe('calculateMessageSize', () => {
    test('returns approximately 150 bytes for CRDT operations', () => {
      const operation: Operation = {
        id: 'node1-123-0',
        type: 'increment',
        nodeId: 'node1',
        timestamp: 123,
        beforeState: { state: { counts: {} }, timestamp: 123, operationId: 'before' },
        afterState: { state: { counts: {} }, timestamp: 123, operationId: 'after' }
      }

      const size = calculateMessageSize(operation)
      expect(size).toBe(150)
    })
  })
})
