import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import VisualizationArea from './VisualizationArea'
import { CRDTProvider } from '../contexts/CRDTContext'

describe('VisualizationArea', () => {
  it('renders without crashing', () => {
    render(
      <CRDTProvider>
        <VisualizationArea />
      </CRDTProvider>
    )
    expect(screen.getByTestId('visualization-area')).toBeInTheDocument()
  })

  it('displays NodesContainer', () => {
    render(
      <CRDTProvider>
        <VisualizationArea />
      </CRDTProvider>
    )
    expect(screen.getByTestId('nodes-container')).toBeInTheDocument()
  })

  it('has proper container structure', () => {
    render(
      <CRDTProvider>
        <VisualizationArea />
      </CRDTProvider>
    )
    const area = screen.getByTestId('visualization-area')
    expect(area.tagName).toBe('DIV')
    expect(area.className).toContain('flex')
  })
})
