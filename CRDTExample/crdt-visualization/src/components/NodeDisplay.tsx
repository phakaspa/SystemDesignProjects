import { useEffect, useRef } from 'react'
import { motion, useSpring, useMotionValue, useTransform } from 'framer-motion'

interface NodeDisplayProps {
  nodeId: string
  counts: Record<string, number>
  color: string
  isActive?: boolean
  changedKeys?: string[]
}

function AnimatedCounter({ value }: { value: number }) {
  const motionValue = useMotionValue(value)
  const spring = useSpring(motionValue, { stiffness: 100, damping: 20 })
  const display = useTransform(spring, v => Math.round(v))
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    motionValue.set(value)
  }, [value, motionValue])

  useEffect(() => {
    return display.on('change', v => {
      if (ref.current) ref.current.textContent = String(v)
    })
  }, [display])

  return <span ref={ref}>{value}</span>
}

function NodeDisplay({ nodeId, counts, color, isActive = false, changedKeys = [] }: NodeDisplayProps) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const maxCount = Math.max(...Object.values(counts), 1)

  return (
    <motion.div
      data-testid="node-display"
      data-active={String(isActive)}
      className="bg-white rounded-lg shadow-md p-6 border-4"
      style={{ borderColor: color }}
      animate={{
        scale: isActive ? 1.05 : 1,
        boxShadow: isActive
          ? `0 0 20px ${color}66`
          : '0 4px 6px -1px rgba(0,0,0,0.1)',
        backgroundColor: isActive ? `${color}11` : '#ffffff',
      }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center gap-3 mb-4">
        <span className="text-4xl">💻</span>
        <h3 className="text-xl font-bold" style={{ color }}>
          Node {nodeId}
        </h3>
      </div>

      <div className="mb-4">
        <div className="text-3xl font-bold text-gray-900">
          Total: <AnimatedCounter value={total} />
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-700 mb-2">Per-Node Counts:</h4>
        {Object.entries(counts).map(([node, count]) => {
          const barWidth = (count / maxCount) * 100
          const isChanged = changedKeys.includes(node)
          return (
            <div key={node} className="flex items-center gap-2">
              <span className={`text-sm font-medium w-16 ${isChanged ? 'text-amber-600 font-bold' : 'text-gray-600'}`}>
                Node {node}: {count}
              </span>
              <div className="flex-1 h-4 bg-gray-200 rounded overflow-hidden">
                <motion.div
                  className={`h-full ${isChanged ? 'bg-amber-500' : 'bg-blue-500'}`}
                  animate={{ width: `${barWidth}%` }}
                  transition={{ type: 'spring', stiffness: 100, damping: 20 }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

export default NodeDisplay
