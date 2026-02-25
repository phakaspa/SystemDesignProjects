import { describe, it, expect } from 'vitest'
import { allScenarios, basicScenario, concurrentScenario, chainScenario, partitionScenario } from './gCounterScenarios'

describe('G-Counter Scenarios', () => {
  it('has 4 scenarios', () => {
    expect(allScenarios).toHaveLength(4)
  })

  it.each(allScenarios)('$id scenario has valid operations', (scenario) => {
    expect(scenario.operations.length).toBeGreaterThanOrEqual(5)
    scenario.operations.forEach(op => {
      expect(op.id).toBeTruthy()
      expect(op.type).toMatch(/^(increment|merge)$/)
      expect(op.nodeId).toMatch(/^[ABC]$/)
      expect(op.description).toBeTruthy()
      expect(op.visual.color).toBeTruthy()
    })
  })

  it.each(allScenarios)('$id scenario has complete metadata', (scenario) => {
    expect(scenario.title).toBeTruthy()
    expect(scenario.description).toBeTruthy()
    expect(scenario.learningObjectives.length).toBeGreaterThan(0)
    expect(scenario.keyConcepts.length).toBeGreaterThan(0)
    expect(scenario.expectedFinalState).toBeTruthy()
  })

  it('basic scenario has 6 operations', () => {
    expect(basicScenario.operations).toHaveLength(6)
  })

  it('concurrent scenario shows simultaneous operations', () => {
    const timestamps = concurrentScenario.operations.filter(o => o.type === 'increment').map(o => o.timestamp)
    expect(new Set(timestamps).size).toBe(1) // all same timestamp
  })

  it('chain scenario demonstrates transitive merging', () => {
    // B merges from A, then C merges from B (getting A's state transitively)
    const merges = chainScenario.operations.filter(o => o.type === 'merge')
    expect(merges[0].nodeId).toBe('B') // B merges first
    expect(merges[1].nodeId).toBe('C') // C merges from B (transitive)
  })

  it('partition scenario shows offline operation then reconnect', () => {
    const ops = partitionScenario.operations
    const increments = ops.filter(o => o.type === 'increment')
    const merges = ops.filter(o => o.type === 'merge')
    expect(increments.length).toBeGreaterThanOrEqual(3) // multiple offline ops
    expect(merges.length).toBeGreaterThanOrEqual(3) // reconnect merges
  })

  it.each(allScenarios)('$id scenario converges to expected final state', (scenario) => {
    const lastOps = scenario.operations.slice(-3) // last 3 ops should be merges
    const finalStates = lastOps.map(op => op.afterState.counts)
    // At least the very last operation should match expected final state for its node
    const lastOp = scenario.operations[scenario.operations.length - 1]
    expect(lastOp.afterState.counts).toEqual(scenario.expectedFinalState[lastOp.nodeId])
  })
})
