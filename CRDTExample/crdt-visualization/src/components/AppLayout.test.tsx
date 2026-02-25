import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import AppLayout from './AppLayout'

describe('AppLayout', () => {
  it('renders without crashing', () => {
    render(<AppLayout><div>Test Content</div></AppLayout>)
    expect(screen.getByText('Test Content')).toBeInTheDocument()
  })

  it('renders children components', () => {
    render(
      <AppLayout>
        <div data-testid="child-component">Child</div>
      </AppLayout>
    )
    expect(screen.getByTestId('child-component')).toBeInTheDocument()
  })

  it('has proper layout structure', () => {
    const { container } = render(<AppLayout><div>Content</div></AppLayout>)
    const layout = container.firstChild as HTMLElement
    expect(layout).toBeInTheDocument()
    expect(layout.tagName).toBe('DIV')
  })

  it('applies correct CSS classes for layout', () => {
    const { container } = render(<AppLayout><div>Content</div></AppLayout>)
    const layout = container.firstChild as HTMLElement
    expect(layout.className).toContain('min-h-screen')
  })
})
