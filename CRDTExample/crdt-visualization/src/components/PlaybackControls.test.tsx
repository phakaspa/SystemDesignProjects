import { describe, it, expect } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
import PlaybackControls from './PlaybackControls'
import { CRDTProvider } from '../contexts/CRDTContext'

function renderControls() {
  return render(
    <CRDTProvider>
      <PlaybackControls />
    </CRDTProvider>
  )
}

describe('PlaybackControls', () => {
  it('renders without crashing', () => {
    renderControls()
    expect(screen.getByTestId('playback-controls')).toBeInTheDocument()
  })

  it('has play/pause button', () => {
    renderControls()
    expect(screen.getByLabelText('Play')).toBeInTheDocument()
  })

  it('has jump to start/end buttons', () => {
    renderControls()
    expect(screen.getByLabelText('Jump to Start')).toBeInTheDocument()
    expect(screen.getByLabelText('Jump to End')).toBeInTheDocument()
  })

  it('has speed dropdown', () => {
    renderControls()
    const select = screen.getByTestId('speed-select')
    expect(select).toBeInTheDocument()
    expect(select).toHaveValue('1')
  })

  it('step backward is disabled at start', () => {
    renderControls()
    expect(screen.getByLabelText('Step Backward')).toBeDisabled()
  })

  it('keyboard Space toggles play/pause', () => {
    renderControls()
    act(() => { fireEvent.keyDown(window, { key: ' ' }) })
    expect(screen.getByLabelText('Pause')).toBeInTheDocument()
    act(() => { fireEvent.keyDown(window, { key: ' ' }) })
    expect(screen.getByLabelText('Play')).toBeInTheDocument()
  })

  it('keyboard ArrowRight steps forward', () => {
    renderControls()
    act(() => { fireEvent.keyDown(window, { key: 'ArrowRight' }) })
    expect(screen.getByText(/Operation 2 of 6/i)).toBeInTheDocument()
  })
})
