import { useCRDT } from '../contexts/CRDTContext'
import { MESSAGE_SIZE } from '../utils/constants'

function CurrentOperation() {
  const { getCurrentOperation } = useCRDT()
  const op = getCurrentOperation()

  if (!op) return null

  return (
    <section data-testid="current-operation" className="bg-gray-50 rounded-lg p-3 border border-gray-200">
      <h2 className="text-sm font-semibold text-gray-900 mb-2">Current Operation</h2>
      <div className="space-y-2 text-xs text-gray-600">
        <div>
          <span className="font-medium text-gray-700">Type:</span>{' '}
          <span className="capitalize" style={{ color: op.visual.color }}>{op.type}</span>
        </div>
        <div>
          <span className="font-medium text-gray-700">Description:</span>{' '}
          {op.description}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-2">
          <div className="bg-white rounded p-2 border">
            <div className="font-medium text-gray-700 mb-1">Before</div>
            {Object.entries(op.beforeState.counts).map(([k, v]) => (
              <div key={k}>Node {k}: {v}</div>
            ))}
          </div>
          <div className="bg-white rounded p-2 border">
            <div className="font-medium text-gray-700 mb-1">After</div>
            {Object.entries(op.afterState.counts).map(([k, v]) => {
              const changed = op.beforeState.counts[k] !== v
              return (
                <div key={k} className={changed ? 'text-amber-600 font-medium' : ''}>
                  Node {k}: {v}
                </div>
              )
            })}
          </div>
        </div>

        {op.changes.length > 0 && (
          <div>
            <span className="font-medium text-gray-700">Changes:</span>{' '}
            {op.changes.map(c => `Node ${c.nodeId}: ${c.before} → ${c.after}`).join(', ')}
          </div>
        )}

        {op.type === 'merge' && (
          <div className="text-gray-400">
            Message size: ~{MESSAGE_SIZE.CRDT_OPERATION} bytes
          </div>
        )}
      </div>
    </section>
  )
}

export default CurrentOperation
