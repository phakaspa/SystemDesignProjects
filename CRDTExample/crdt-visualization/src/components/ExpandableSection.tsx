import { useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface ExpandableSectionProps {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}

function ExpandableSection({ title, children, defaultOpen = false }: ExpandableSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <section className="border-b border-gray-100 pb-3">
      <button
        className="w-full flex items-center justify-between text-left"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        <span className="text-gray-400 text-xs">{isOpen ? '▼' : '▶'}</span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-2 text-xs text-gray-600 leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default ExpandableSection
