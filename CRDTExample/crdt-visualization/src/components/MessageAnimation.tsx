import { motion } from 'framer-motion'
import type { Operation } from '../types/scenario'
import { MESSAGE_SIZE, ANIMATION_DURATIONS } from '../utils/constants'

interface MessageAnimationProps {
  operation: Operation | null
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  A: { x: 80, y: 60 },
  B: { x: 240, y: 60 },
  C: { x: 400, y: 60 },
}

function MessageAnimation({ operation }: MessageAnimationProps) {
  if (!operation || operation.type !== 'merge') return null

  const destId = operation.nodeId
  const sourceIds = operation.visual.highlightNodes.filter(id => id !== destId)
  const dest = NODE_POSITIONS[destId]

  return (
    <div className="absolute inset-0 pointer-events-none" data-testid="message-animation">
      <svg width="100%" height="120" className="overflow-visible">
        {sourceIds.map(srcId => {
          const src = NODE_POSITIONS[srcId]
          return (
            <g key={srcId}>
              <line
                x1={src.x} y1={src.y} x2={dest.x} y2={dest.y}
                stroke={operation.visual.color}
                strokeWidth={2}
                strokeDasharray="6 4"
                opacity={0.4}
              />
              <motion.circle
                cx={src.x}
                cy={src.y}
                r={8}
                fill={operation.visual.color}
                animate={{ cx: dest.x, cy: dest.y }}
                transition={{ duration: ANIMATION_DURATIONS.messageTravel / 1000, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.5 }}
              />
            </g>
          )
        })}
      </svg>
      <div className="absolute bottom-0 left-0 right-0 text-center text-xs text-gray-500 pointer-events-auto">
        <span>{operation.description}</span>
        <span className="ml-2 text-gray-400">({MESSAGE_SIZE.CRDT_OPERATION} bytes)</span>
      </div>
    </div>
  )
}

export default MessageAnimation
