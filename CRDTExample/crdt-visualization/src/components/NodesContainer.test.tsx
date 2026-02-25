import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import NodesContainer from './NodesContainer'
import { CRDTProvider } from '../contexts/CRDTContext'

describe('NodesContainer', () => {
  it('renders without crashing', () => {
    render(
      <CRDTProvider>
        <NodesContainer />
      </CRDTProvider>
    )
    expect(screen.getByTestId('nodes-container')).toBeInTheDocument()
  })

  it('displays 3 NodeDisplay components', () => {
    render(
      <CRDTProvider>
        <NodesContainer />
      </CRDTProvider>
    )
    const headings = screen.getAllByRole('heading', { level: 3 })
    expect(headings).toHaveLength(3)
    expect(headings[0]).toHaveTextContent(/Node A/i)
    expect(headings[1]).toHaveTextContent(/Node B/i)
    expect(headings[2]).toHaveTextContent(/Node C/i)
  })

  it('passes correct state to each node', () => {
    render(
      <CRDTProvider>
        <NodesContainer />
      </CRDTProvider>
    )
    const totals = screen.getAllByText((_content, element) =>
      element?.className?.includes('text-3xl') === true && element.textContent === 'Total: 0'
    )
    expect(totals.length).toBe(3)
  })

  it('uses grid layout', () => {
    render(
      <CRDTProvider>
        <NodesContainer />
      </CRDTProvider>
    )
    const nodesContainer = screen.getByTestId('nodes-container')
    expect(nodesContainer.className).toContain('grid')
  })

  it('marks the active node based on current operation', () => {
    render(
      <CRDTProvider>
        <NodesContainer />
      </CRDTProvider>
    )
    const nodeDisplays = screen.getAllByTestId('node-display')
    // At initial state (index 0, first op targets A), Node A should be active
    const activeNodes = nodeDisplays.filter(n => n.dataset.active === 'true')
    const inactiveNodes = nodeDisplays.filter(n => n.dataset.active === 'false')
    expect(activeNodes.length).toBe(1)
    expect(inactiveNodes.length).toBe(2)
  })
})
