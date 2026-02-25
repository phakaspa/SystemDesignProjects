import { type MouseEvent } from 'react'
import { useCRDT } from '../contexts/CRDTContext'

function ProgressBar() {
  const { operations, currentOperationIndex, getCurrentOperation, jumpToOperation } = useCRDT()

  const currentOp = getCurrentOperation()
  const progress = ((currentOperationIndex + 1) / operations.length) * 100

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    const index = Math.round(ratio * (operations.length - 1))
    jumpToOperation(index)
  }

  return (
    <div data-testid="progress-bar" className="w-full mt-3">
      <div
        data-testid="progress-bar-track"
        className="w-full h-2 bg-gray-200 rounded-full cursor-pointer"
        onClick={handleClick}
      >
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between mt-1 text-xs text-gray-500">
        <span>Operation {currentOperationIndex + 1} of {operations.length}</span>
        <span className="truncate ml-2">{currentOp?.description ?? ''}</span>
      </div>
    </div>
  )
}

export default ProgressBar
