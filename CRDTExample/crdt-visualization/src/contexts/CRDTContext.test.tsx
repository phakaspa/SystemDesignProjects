import { describe, it, expect } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { CRDTProvider, useCRDT } from './CRDTContext'

function TestComponent() {
  const context = useCRDT()
  return (
    <div>
      <div data-testid="scenario-id">{context.scenario.id}</div>
      <div data-testid="operation-count">{context.operations.length}</div>
      <div data-testid="current-index">{context.currentOperationIndex}</div>
      <div data-testid="is-playing">{context.isPlaying ? 'playing' : 'paused'}</div>
      <div data-testid="speed">{context.speed}</div>
      <button onClick={context.stepForward} data-testid="step-forward">Forward</button>
      <button onClick={context.stepBackward} data-testid="step-backward">Backward</button>
      <button onClick={context.play} data-testid="play">Play</button>
      <button onClick={context.pause} data-testid="pause">Pause</button>
      <button onClick={() => context.setSpeed(2)} data-testid="set-speed-2">Speed 2x</button>
      <button onClick={() => context.setSpeed(0.5)} data-testid="set-speed-half">Speed 0.5x</button>
      <button onClick={() => context.jumpToOperation(3)} data-testid="jump-to-3">Jump to 3</button>
      <button onClick={context.jumpToStart} data-testid="jump-start">Start</button>
      <button onClick={context.jumpToEnd} data-testid="jump-end">End</button>
    </div>
  )
}

describe('CRDTContext', () => {
  it('provides initial state', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    expect(screen.getByTestId('scenario-id')).toHaveTextContent('basic')
    expect(screen.getByTestId('operation-count')).toHaveTextContent('6')
    expect(screen.getByTestId('current-index')).toHaveTextContent('0')
    expect(screen.getByTestId('is-playing')).toHaveTextContent('paused')
  })

  it('stepForward advances to next operation', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('step-forward').click() })
    expect(screen.getByTestId('current-index')).toHaveTextContent('1')
  })

  it('stepBackward returns to previous operation', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('step-forward').click() })
    act(() => { screen.getByTestId('step-backward').click() })
    expect(screen.getByTestId('current-index')).toHaveTextContent('0')
  })

  it('play sets isPlaying to true', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('play').click() })
    expect(screen.getByTestId('is-playing')).toHaveTextContent('playing')
  })

  it('pause sets isPlaying to false', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('play').click() })
    act(() => { screen.getByTestId('pause').click() })
    expect(screen.getByTestId('is-playing')).toHaveTextContent('paused')
  })

  it('provides speed with default value of 1', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    expect(screen.getByTestId('speed')).toHaveTextContent('1')
  })

  it('setSpeed updates speed value', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('set-speed-2').click() })
    expect(screen.getByTestId('speed')).toHaveTextContent('2')
  })

  it('setSpeed supports 0.5x speed', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('set-speed-half').click() })
    expect(screen.getByTestId('speed')).toHaveTextContent('0.5')
  })

  it('jumpToOperation sets current index and pauses', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('jump-to-3').click() })
    expect(screen.getByTestId('current-index')).toHaveTextContent('3')
    expect(screen.getByTestId('is-playing')).toHaveTextContent('paused')
  })

  it('jumpToStart resets to first operation', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('step-forward').click() })
    act(() => { screen.getByTestId('step-forward').click() })
    act(() => { screen.getByTestId('jump-start').click() })
    expect(screen.getByTestId('current-index')).toHaveTextContent('0')
  })

  it('jumpToEnd advances to last operation', () => {
    render(
      <CRDTProvider>
        <TestComponent />
      </CRDTProvider>
    )
    act(() => { screen.getByTestId('jump-end').click() })
    expect(screen.getByTestId('current-index')).toHaveTextContent('5')
  })
})
