import { motion } from 'framer-motion'
import { useCRDT } from '../contexts/CRDTContext'

function Timeline() {
  const { operations, currentOperationIndex, jumpToOperation } = useCRDT()

  return (
    <div data-testid="timeline" className="w-full mt-4">
      <div className="relative flex items-center gap-1">
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-300 -translate-y-1/2" />
        {operations.map((op, index) => {
          const isCurrent = index === currentOperationIndex
          return (
            <motion.button
              key={op.id}
              data-testid="timeline-marker"
              data-current={String(isCurrent)}
              title={op.description}
              className="relative z-10 flex-1 flex justify-center cursor-pointer"
              onClick={() => jumpToOperation(index)}
              whileHover={{ scale: 1.2 }}
            >
              <motion.div
                className="rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: op.visual.color }}
                animate={{
                  width: isCurrent ? 28 : 20,
                  height: isCurrent ? 28 : 20,
                  boxShadow: isCurrent ? `0 0 8px ${op.visual.color}` : 'none',
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              >
                {op.type === 'merge' ? '⇄' : '●'}
              </motion.div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

export default Timeline
