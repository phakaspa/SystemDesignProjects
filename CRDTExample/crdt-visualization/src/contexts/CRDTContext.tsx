import { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from 'react'
import type { Scenario, Operation, NodeState, Message } from '../types/scenario'
import { basicScenario, allScenarios } from '../scenarios/gCounterScenarios'
import { ANIMATION_DURATIONS } from '../utils/constants'

type Speed = 0.5 | 1 | 2

interface CRDTContextType {
  scenario: Scenario
  operations: Operation[]
  currentOperationIndex: number
  isPlaying: boolean
  speed: Speed
  nodeStates: Record<string, NodeState>
  messages: Message[]
  selectScenario: (scenarioId: string) => void
  getCurrentOperation: () => Operation | null
  getNodeState: (nodeId: string) => NodeState
  getMessages: () => Message[]
  stepForward: () => void
  stepBackward: () => void
  play: () => void
  pause: () => void
  setSpeed: (speed: Speed) => void
  jumpToOperation: (index: number) => void
  jumpToStart: () => void
  jumpToEnd: () => void
}

const CRDTContext = createContext<CRDTContextType | undefined>(undefined)

function getOperationDuration(op: Operation, speed: Speed): number {
  const base = op.type === 'merge'
    ? ANIMATION_DURATIONS.operation + ANIMATION_DURATIONS.messageTravel + ANIMATION_DURATIONS.stateUpdate
    : ANIMATION_DURATIONS.operation
  return base / speed
}

export function CRDTProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenarioState] = useState<Scenario>(basicScenario)
  const [currentOperationIndex, setCurrentOperationIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const timeoutRef = useRef<number | null>(null)

  const initializeNodeStates = useCallback((): Record<string, NodeState> => {
    const states: Record<string, NodeState> = {}
    Object.entries(scenario.initialState).forEach(([nodeId, counts]) => {
      states[nodeId] = { nodeId, counts, operationHistory: [] }
    })
    return states
  }, [scenario])

  const [nodeStates, setNodeStates] = useState<Record<string, NodeState>>(initializeNodeStates())
  const [messages] = useState<Message[]>([])

  const applyOperation = (op: Operation, states: Record<string, NodeState>) => {
    const newStates = { ...states }
    newStates[op.nodeId] = {
      ...newStates[op.nodeId],
      counts: { ...op.afterState.counts },
      operationHistory: [...newStates[op.nodeId].operationHistory, op],
    }
    return newStates
  }

  const revertToState = useCallback((index: number) => {
    const newStates = initializeNodeStates()
    for (let i = 0; i <= index; i++) {
      const op = scenario.operations[i]
      Object.assign(newStates[op.nodeId], { counts: { ...op.afterState.counts } })
    }
    return newStates
  }, [initializeNodeStates, scenario.operations])

  const stepForward = () => {
    if (currentOperationIndex < scenario.operations.length - 1) {
      const nextIndex = currentOperationIndex + 1
      const op = scenario.operations[nextIndex]
      setNodeStates(prev => applyOperation(op, prev))
      setCurrentOperationIndex(nextIndex)
    }
  }

  const stepBackward = () => {
    if (currentOperationIndex > 0) {
      const prevIndex = currentOperationIndex - 1
      setNodeStates(revertToState(prevIndex))
      setCurrentOperationIndex(prevIndex)
    }
  }

  const play = () => setIsPlaying(true)
  const pause = () => setIsPlaying(false)

  const jumpToOperation = (index: number) => {
    const clamped = Math.max(0, Math.min(index, scenario.operations.length - 1))
    setNodeStates(revertToState(clamped))
    setCurrentOperationIndex(clamped)
    setIsPlaying(false)
  }

  const jumpToStart = () => jumpToOperation(0)
  const jumpToEnd = () => jumpToOperation(scenario.operations.length - 1)

  useEffect(() => {
    if (!isPlaying) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      return
    }

    const scheduleNext = () => {
      setCurrentOperationIndex(prev => {
        if (prev < scenario.operations.length - 1) {
          const nextIndex = prev + 1
          const op = scenario.operations[nextIndex]
          setNodeStates(states => applyOperation(op, states))

          const duration = getOperationDuration(op, speed)
          timeoutRef.current = window.setTimeout(scheduleNext, duration)

          return nextIndex
        } else {
          setIsPlaying(false)
          return prev
        }
      })
    }

    const currentOp = scenario.operations[currentOperationIndex]
    const duration = getOperationDuration(currentOp, speed)
    timeoutRef.current = window.setTimeout(scheduleNext, duration)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [isPlaying, speed, scenario.operations, currentOperationIndex])

  const selectScenario = (scenarioId: string) => {
    const found = allScenarios.find(s => s.id === scenarioId)
    if (!found) return
    setScenarioState(found)
    setCurrentOperationIndex(0)
    setIsPlaying(false)
    const states: Record<string, NodeState> = {}
    Object.entries(found.initialState).forEach(([nodeId, counts]) => {
      states[nodeId] = { nodeId, counts, operationHistory: [] }
    })
    setNodeStates(states)
  }

  const getCurrentOperation = (): Operation | null =>
    scenario.operations[currentOperationIndex] || null

  const getNodeState = (nodeId: string): NodeState =>
    nodeStates[nodeId] || { nodeId, counts: {}, operationHistory: [] }

  const getMessages = (): Message[] => messages

  const value: CRDTContextType = {
    scenario,
    operations: scenario.operations,
    currentOperationIndex,
    isPlaying,
    speed,
    nodeStates,
    messages,
    selectScenario,
    getCurrentOperation,
    getNodeState,
    getMessages,
    stepForward,
    stepBackward,
    play,
    pause,
    setSpeed,
    jumpToOperation,
    jumpToStart,
    jumpToEnd,
  }

  return <CRDTContext.Provider value={value}>{children}</CRDTContext.Provider>
}

export function useCRDT() {
  const context = useContext(CRDTContext)
  if (!context) {
    throw new Error('useCRDT must be used within CRDTProvider')
  }
  return context
}
