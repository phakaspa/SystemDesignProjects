import { describe, it, expect } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import Header from './Header'
import { CRDTProvider } from '../contexts/CRDTContext'

function renderHeader() {
  return render(
    <CRDTProvider>
      <Header />
    </CRDTProvider>
  )
}

describe('Header', () => {
  it('renders without crashing', () => {
    renderHeader()
    expect(screen.getByText('CRDT Visualization')).toBeInTheDocument()
  })

  it('displays scenario selector with all scenarios', () => {
    renderHeader()
    const selector = screen.getByTestId('scenario-selector')
    expect(selector).toBeInTheDocument()
    expect(selector.querySelectorAll('option')).toHaveLength(4)
  })

  it('defaults to basic scenario', () => {
    renderHeader()
    const selector = screen.getByTestId('scenario-selector') as HTMLSelectElement
    expect(selector.value).toBe('basic')
  })

  it('switching scenario changes selection', () => {
    renderHeader()
    const selector = screen.getByTestId('scenario-selector') as HTMLSelectElement
    act(() => {
      selector.value = 'concurrent'
      selector.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(selector.value).toBe('concurrent')
  })
})
