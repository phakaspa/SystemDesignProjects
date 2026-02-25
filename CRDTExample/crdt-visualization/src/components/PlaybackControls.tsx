import { useEffect } from 'react'
import { useCRDT } from '../contexts/CRDTContext'
import ProgressBar from './ProgressBar'

function PlaybackControls() {
  const {
    currentOperationIndex, operations, isPlaying, speed,
    stepBackward, stepForward, play, pause,
    jumpToStart, jumpToEnd, setSpeed,
  } = useCRDT()

  const isAtStart = currentOperationIndex === 0
  const isAtEnd = currentOperationIndex === operations.length - 1

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      switch (e.key) {
        case ' ': e.preventDefault(); isPlaying ? pause() : play(); break
        case 'ArrowLeft': stepBackward(); break
        case 'ArrowRight': stepForward(); break
        case 'Home': jumpToStart(); break
        case 'End': jumpToEnd(); break
        case '1': setSpeed(0.5); break
        case '2': setSpeed(1); break
        case '3': setSpeed(2); break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, stepBackward, stepForward, play, pause, jumpToStart, jumpToEnd, setSpeed])

  const btn = "px-3 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"

  return (
    <div 
      data-testid="playback-controls"
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mt-4"
    >
      <div className="flex items-center justify-center gap-2">
        <button className={`${btn} bg-gray-200 text-gray-700 hover:bg-gray-300`} disabled={isAtStart} onClick={jumpToStart} aria-label="Jump to Start">⏮</button>
        <button className={`${btn} bg-gray-200 text-gray-700 hover:bg-gray-300`} disabled={isAtStart} onClick={stepBackward} aria-label="Step Backward">◀</button>
        <button className={`${btn} px-5 bg-blue-500 text-white hover:bg-blue-600`} onClick={isPlaying ? pause : play} aria-label={isPlaying ? "Pause" : "Play"}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <button className={`${btn} bg-gray-200 text-gray-700 hover:bg-gray-300`} disabled={isAtEnd} onClick={stepForward} aria-label="Step Forward">▶</button>
        <button className={`${btn} bg-gray-200 text-gray-700 hover:bg-gray-300`} disabled={isAtEnd} onClick={jumpToEnd} aria-label="Jump to End">⏭</button>

        <select
          data-testid="speed-select"
          className="ml-3 px-2 py-2 border border-gray-300 rounded-md text-sm bg-white"
          value={speed}
          onChange={e => setSpeed(Number(e.target.value) as 0.5 | 1 | 2)}
          aria-label="Playback Speed"
        >
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={2}>2x</option>
        </select>
      </div>
      <ProgressBar />
    </div>
  )
}

export default PlaybackControls
