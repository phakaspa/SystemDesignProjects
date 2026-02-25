import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MessageAnimation from './MessageAnimation'
import type { Operation } from '../types/scenario'

const incrementOp: Operation = {
  id: 'A-1000-1',
  type: 'increment',
  nodeId: 'A',
  timestamp: 1000,
  beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 },
  afterState: { counts: { A: 5, B: 0, C: 0 }, timestamp: 1000 },
  changes: [{ nodeId: 'A', before: 0, after: 5 }],
  description: 'Node A increments its counter by 5',
  visual: { color: '#4CAF50', duration: 1000, highlightNodes: ['A'] },
}

const mergeOp: Operation = {
  id: 'A-4000-2',
  type: 'merge',
  nodeId: 'A',
  timestamp: 4000,
  beforeState: { counts: { A: 5, B: 0, C: 0 }, timestamp: 4000 },
  afterState: { counts: { A: 5, B: 3, C: 0 }, timestamp: 4000 },
  changes: [{ nodeId: 'B', before: 0, after: 3 }],
  description: 'Node A merges state from Node B',
  visual: { color: '#4CAF50', duration: 1500, highlightNodes: ['A', 'B'] },
}

describe('MessageAnimation', () => {
  it('renders nothing for increment operations', () => {
    const { container } = render(<MessageAnimation operation={incrementOp} />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('renders nothing when operation is null', () => {
    const { container } = render(<MessageAnimation operation={null} />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('renders SVG for merge operations', () => {
    const { container } = render(<MessageAnimation operation={mergeOp} />)
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('displays message info with operation description', () => {
    render(<MessageAnimation operation={mergeOp} />)
    expect(screen.getByText(/Node A merges state from Node B/i)).toBeInTheDocument()
  })

  it('displays message size', () => {
    render(<MessageAnimation operation={mergeOp} />)
    expect(screen.getByText(/150 bytes/i)).toBeInTheDocument()
  })
})
