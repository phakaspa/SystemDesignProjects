import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import CurrentOperation from './CurrentOperation'
import { CRDTProvider } from '../contexts/CRDTContext'

describe('CurrentOperation', () => {
  it('renders current operation details', () => {
    render(
      <CRDTProvider>
        <CurrentOperation />
      </CRDTProvider>
    )
    expect(screen.getByTestId('current-operation')).toBeInTheDocument()
    expect(screen.getByText('Current Operation')).toBeInTheDocument()
  })

  it('shows before and after states', () => {
    render(
      <CRDTProvider>
        <CurrentOperation />
      </CRDTProvider>
    )
    expect(screen.getByText('Before')).toBeInTheDocument()
    expect(screen.getByText('After')).toBeInTheDocument()
  })

  it('shows operation description', () => {
    render(
      <CRDTProvider>
        <CurrentOperation />
      </CRDTProvider>
    )
    expect(screen.getByText(/Node A increments/i)).toBeInTheDocument()
  })
})
