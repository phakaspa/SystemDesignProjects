import { useCRDT } from '../contexts/CRDTContext'
import { allScenarios } from '../scenarios/gCounterScenarios'

function Header() {
  const { scenario, selectScenario } = useCRDT()

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">CRDT Visualization</h1>
        <div className="flex gap-4">
          <select
            data-testid="scenario-selector"
            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={scenario.id}
            onChange={e => selectScenario(e.target.value)}
          >
            {allScenarios.map(s => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
          <select
            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled
          >
            <option>G-Counter</option>
          </select>
        </div>
      </div>
    </header>
  )
}

export default Header
