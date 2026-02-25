import { describe, test, expect } from 'vitest'
import { GCounter } from './GCounter'

describe('GCounter', () => {
  describe('Basic Operations', () => {
    test('increment increases node count', () => {
      const counter = new GCounter('node1')
      counter.increment()
      expect(counter.getValue()).toBe(1)
      counter.increment()
      expect(counter.getValue()).toBe(2)
    })

    test('getValue returns sum of all counts', () => {
      const counter = new GCounter('node1')
      counter.increment()
      counter.increment()
      counter.increment()
      expect(counter.getValue()).toBe(3)
    })

    test('getState returns current state snapshot', () => {
      const counter = new GCounter('node1')
      counter.increment()
      const state = counter.getState()
      expect(state.counts).toEqual({ node1: 1 })
    })
  })

  describe('Merge Operations', () => {
    test('merge takes maximum of each node', () => {
      const counter1 = new GCounter('node1')
      const counter2 = new GCounter('node2')
      
      counter1.increment()
      counter1.increment()
      counter2.increment()
      
      counter1.merge(counter2.getState())
      
      expect(counter1.getValue()).toBe(3)
      expect(counter1.getState().counts).toEqual({ node1: 2, node2: 1 })
    })

    test('merge with higher values keeps higher values', () => {
      const counter1 = new GCounter('node1')
      const counter2 = new GCounter('node1')
      
      counter1.increment()
      counter2.increment()
      counter2.increment()
      counter2.increment()
      
      counter1.merge(counter2.getState())
      
      expect(counter1.getValue()).toBe(3)
    })
  })

  describe('CRDT Properties', () => {
    test('merge is commutative', () => {
      const counter1a = new GCounter('node1')
      const counter1b = new GCounter('node1')
      const counter2 = new GCounter('node2')
      const counter3 = new GCounter('node3')
      
      counter1a.increment()
      counter1a.increment()
      counter1b.increment()
      counter1b.increment()
      counter2.increment()
      counter3.increment()
      counter3.increment()
      counter3.increment()
      
      // Path 1: merge in order 2, 3
      counter1a.merge(counter2.getState())
      counter1a.merge(counter3.getState())
      
      // Path 2: merge in order 3, 2
      counter1b.merge(counter3.getState())
      counter1b.merge(counter2.getState())
      
      expect(counter1a.getValue()).toBe(counter1b.getValue())
      expect(counter1a.getState().counts).toEqual(counter1b.getState().counts)
    })

    test('merge is associative', () => {
      const counter1a = new GCounter('node1')
      const counter1b = new GCounter('node1')
      const counter2a = new GCounter('node2')
      const counter2b = new GCounter('node2')
      const counter3 = new GCounter('node3')
      
      counter1a.increment()
      counter1b.increment()
      counter2a.increment()
      counter2a.increment()
      counter2b.increment()
      counter2b.increment()
      counter3.increment()
      counter3.increment()
      counter3.increment()
      
      // Path 1: merge(merge(A,B),C)
      counter1a.merge(counter2a.getState())
      counter1a.merge(counter3.getState())
      
      // Path 2: merge(A,merge(B,C))
      counter2b.merge(counter3.getState())
      counter1b.merge(counter2b.getState())
      
      expect(counter1a.getValue()).toBe(counter1b.getValue())
      expect(counter1a.getState().counts).toEqual(counter1b.getState().counts)
    })

    test('merge is idempotent', () => {
      const counter1 = new GCounter('node1')
      const counter2 = new GCounter('node2')
      
      counter1.increment()
      counter2.increment()
      counter2.increment()
      
      const state2 = counter2.getState()
      counter1.merge(state2)
      const valueAfterOneMerge = counter1.getValue()
      
      counter1.merge(state2)
      const valueAfterTwoMerges = counter1.getValue()
      
      expect(valueAfterOneMerge).toBe(valueAfterTwoMerges)
    })
  })

  describe('Operation Tracking', () => {
    test('operation history tracks all operations', () => {
      const counter = new GCounter('node1')
      counter.increment()
      counter.increment()
      
      const history = counter.getOperationHistory()
      expect(history).toHaveLength(2)
      expect(history[0].type).toBe('increment')
      expect(history[1].type).toBe('increment')
    })

    test('state snapshots captured before and after operations', () => {
      const counter = new GCounter('node1')
      counter.increment()
      
      const history = counter.getOperationHistory()
      expect(history[0].beforeState).toBeDefined()
      expect(history[0].afterState).toBeDefined()
      expect(history[0].beforeState.state).toEqual({ counts: { node1: 0 } })
      expect(history[0].afterState.state).toEqual({ counts: { node1: 1 } })
    })

    test('operation IDs are unique and follow format', () => {
      const counter = new GCounter('node1')
      counter.increment()
      counter.increment()
      counter.increment()
      
      const history = counter.getOperationHistory()
      const ids = history.map(op => op.id)
      
      // Check uniqueness
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(3)
      
      // Check format: nodeId-timestamp-counter
      ids.forEach(id => {
        expect(id).toMatch(/^node1-\d+-\d+$/)
      })
    })
  })
})
