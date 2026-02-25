import { describe, it, expect } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
import ProgressBar from './ProgressBar'
import { CRDTProvider } from '../contexts/CRDTContext'

function renderProgressBar() {
  return render(
    <CRDTProvider>
      <ProgressBar />
    </CRDTProvider>
  )
}

describe('ProgressBar', () => {
  it('renders without crashing', () => {
    renderProgressBar()
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument()
  })

  it('displays operation counter', () => {
    renderProgressBar()
    expect(screen.getByText(/Operation 1 of 6/i)).toBeInTheDocument()
  })

  it('displays current operation description', () => {
    renderProgressBar()
    expect(screen.getByText(/Node A increments/i)).toBeInTheDocument()
  })

  it('clicking the bar jumps to an operation', () => {
    renderProgressBar()
    const bar = screen.getByTestId('progress-bar-track')
    // Mock getBoundingClientRect for click position calculation
    Object.defineProperty(bar, 'getBoundingClientRect', {
      value: () => ({ left: 0, width: 600, top: 0, height: 10, right: 600, bottom: 10 }),
    })
    // Click at 50% = index 3 of 6
    act(() => {
      fireEvent.click(bar, { clientX: 300 })
    })
    expect(screen.getByText(/Operation 4 of 6/i)).toBeInTheDocument()
  })
})
