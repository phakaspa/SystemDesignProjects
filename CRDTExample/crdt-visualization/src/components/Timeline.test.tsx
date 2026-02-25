import { describe, it, expect } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import Timeline from './Timeline'
import { CRDTProvider } from '../contexts/CRDTContext'

function renderTimeline() {
  return render(
    <CRDTProvider>
      <Timeline />
    </CRDTProvider>
  )
}

describe('Timeline', () => {
  it('renders without crashing', () => {
    renderTimeline()
    expect(screen.getByTestId('timeline')).toBeInTheDocument()
  })

  it('displays a marker for each operation', () => {
    renderTimeline()
    const markers = screen.getAllByTestId('timeline-marker')
    expect(markers).toHaveLength(6)
  })

  it('highlights the current operation marker', () => {
    renderTimeline()
    const markers = screen.getAllByTestId('timeline-marker')
    expect(markers[0].dataset.current).toBe('true')
    expect(markers[1].dataset.current).toBe('false')
  })

  it('shows operation description on hover via title', () => {
    renderTimeline()
    const markers = screen.getAllByTestId('timeline-marker')
    expect(markers[0].getAttribute('title')).toContain('Node A increments')
  })

  it('clicking a marker jumps to that operation', () => {
    renderTimeline()
    const markers = screen.getAllByTestId('timeline-marker')
    act(() => { markers[3].click() })
    // After clicking marker 3, it should be current
    const updatedMarkers = screen.getAllByTestId('timeline-marker')
    expect(updatedMarkers[3].dataset.current).toBe('true')
    expect(updatedMarkers[0].dataset.current).toBe('false')
  })
})
