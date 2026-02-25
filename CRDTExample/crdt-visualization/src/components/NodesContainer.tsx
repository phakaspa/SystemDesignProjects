import { motion, AnimatePresence } from 'framer-motion'
import NodeDisplay from './NodeDisplay'
import { useCRDT } from '../contexts/CRDTContext'

const NODE_COLORS = {
  A: '#4CAF50',
  B: '#2196F3',
  C: '#FF9800',
}

function isConverged(a: Record<string, number>, b: Record<string, number>, c: Record<string, number>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c)])
  for (const k of keys) {
    if ((a[k] ?? 0) !== (b[k] ?? 0) || (b[k] ?? 0) !== (c[k] ?? 0)) return false
  }
  return Object.keys(a).length > 0
}

function NodesContainer() {
  const { getNodeState, getCurrentOperation } = useCRDT()

  const currentOp = getCurrentOperation()
  const activeNodeId = currentOp?.nodeId ?? null
  const changedKeys = currentOp?.changes.map(c => c.nodeId) ?? []

  const nodeA = getNodeState('A')
  const nodeB = getNodeState('B')
  const nodeC = getNodeState('C')

  const converged = isConverged(nodeA.counts, nodeB.counts, nodeC.counts)

  return (
    <div>
      <div data-testid="nodes-container" className="grid grid-cols-3 gap-6 w-full">
        <NodeDisplay nodeId="A" counts={nodeA.counts} color={NODE_COLORS.A} isActive={activeNodeId === 'A'} changedKeys={activeNodeId === 'A' ? changedKeys : []} />
        <NodeDisplay nodeId="B" counts={nodeB.counts} color={NODE_COLORS.B} isActive={activeNodeId === 'B'} changedKeys={activeNodeId === 'B' ? changedKeys : []} />
        <NodeDisplay nodeId="C" counts={nodeC.counts} color={NODE_COLORS.C} isActive={activeNodeId === 'C'} changedKeys={activeNodeId === 'C' ? changedKeys : []} />
      </div>
      <AnimatePresence>
        {converged && (
          <motion.div
            data-testid="convergence-indicator"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 text-center"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-semibold border border-green-300">
              ✅ CONVERGED — All nodes have identical state
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default NodesContainer
