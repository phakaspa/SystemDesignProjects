import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import SidePanel from './SidePanel'
import { CRDTProvider } from '../contexts/CRDTContext'

function renderSidePanel() {
  return render(
    <CRDTProvider>
      <SidePanel />
    </CRDTProvider>
  )
}

describe('SidePanel', () => {
  it('renders without crashing', () => {
    renderSidePanel()
    expect(screen.getByTestId('side-panel')).toBeInTheDocument()
  })

  it('displays overview section', () => {
    renderSidePanel()
    expect(screen.getByText(/Overview/i)).toBeInTheDocument()
    expect(screen.getByText(/Grow-only Counter/i)).toBeInTheDocument()
  })

  it('displays key concepts section', () => {
    renderSidePanel()
    expect(screen.getByText(/Key Concepts/i)).toBeInTheDocument()
    expect(screen.getByText(/Commutativity/i)).toBeInTheDocument()
  })

  it('displays algorithm section', () => {
    renderSidePanel()
    expect(screen.getByText(/Algorithm/i)).toBeInTheDocument()
  })

  it('displays current operation section', () => {
    renderSidePanel()
    expect(screen.getByTestId('current-operation')).toBeInTheDocument()
  })

  it('content is scrollable', () => {
    renderSidePanel()
    const panel = screen.getByTestId('side-panel')
    expect(panel.className).toContain('overflow-y-auto')
  })
})
