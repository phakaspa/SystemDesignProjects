import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import NodeDisplay from './NodeDisplay'

describe('NodeDisplay', () => {
  const mockCounts = { A: 3, B: 2, C: 0 }

  it('renders without crashing', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    expect(screen.getByTestId('node-display')).toBeInTheDocument()
  })

  it('displays node label correctly', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    expect(screen.getByRole('heading', { name: /Node A/i })).toBeInTheDocument()
  })

  it('shows per-node count breakdown', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    expect(screen.getByText(/Node A: 3/i)).toBeInTheDocument()
    expect(screen.getByText(/Node B: 2/i)).toBeInTheDocument()
    expect(screen.getByText(/Node C: 0/i)).toBeInTheDocument()
  })

  it('calculates and displays total value', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    const totalEl = screen.getByText((_content, element) =>
      element?.className?.includes('text-3xl') === true && element.textContent === 'Total: 5'
    )
    expect(totalEl).toBeInTheDocument()
  })

  it('applies color coding to border', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    const node = screen.getByTestId('node-display')
    expect(node.style.borderColor).toBe('rgb(76, 175, 80)')
  })

  // New tests for animation support

  it('defaults isActive to false when not provided', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" />)
    const node = screen.getByTestId('node-display')
    expect(node.dataset.active).toBe('false')
  })

  it('sets data-active to true when isActive is true', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" isActive={true} />)
    const node = screen.getByTestId('node-display')
    expect(node.dataset.active).toBe('true')
  })

  it('sets data-active to false when isActive is false', () => {
    render(<NodeDisplay nodeId="A" counts={mockCounts} color="#4CAF50" isActive={false} />)
    const node = screen.getByTestId('node-display')
    expect(node.dataset.active).toBe('false')
  })
})
