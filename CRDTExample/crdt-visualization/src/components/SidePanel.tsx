import ExpandableSection from './ExpandableSection'
import CurrentOperation from './CurrentOperation'
import { useCRDT } from '../contexts/CRDTContext'

function SidePanel() {
  const { scenario } = useCRDT()

  return (
    <aside 
      data-testid="side-panel"
      className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto"
    >
      <div className="space-y-3">
        <ExpandableSection title="Overview" defaultOpen>
          <p className="mb-2">
            <strong>G-Counter</strong> (Grow-only Counter) is a state-based CRDT where each node
            maintains its own counter. The total value is the sum of all node counters.
          </p>
          <p>
            <strong>Scenario:</strong> {scenario.description}
          </p>
        </ExpandableSection>

        <CurrentOperation />

        <ExpandableSection title="Key Concepts" defaultOpen>
          <ul className="space-y-2">
            <li>
              <strong className="text-gray-800">Commutativity:</strong> Merge order doesn't matter.
              merge(A, B) = merge(B, A). This means nodes can receive updates in any order
              and still converge to the same state.
            </li>
            <li>
              <strong className="text-gray-800">Convergence:</strong> All nodes eventually reach
              the same state after receiving all updates — no coordination required.
            </li>
            <li>
              <strong className="text-gray-800">Merge Logic:</strong> For G-Counter, merge takes
              the maximum of each node's counter: max(local[i], remote[i]) for all nodes i.
            </li>
            <li>
              <strong className="text-gray-800">No Coordination:</strong> Nodes operate independently.
              No locks, no consensus protocol, no central server needed.
            </li>
          </ul>
        </ExpandableSection>

        <ExpandableSection title="Algorithm">
          <pre className="bg-gray-100 rounded p-2 font-mono text-[10px] leading-relaxed whitespace-pre">
{`increment(nodeId):
  counts[nodeId]++

merge(remoteCounts):
  for each node in remoteCounts:
    counts[node] = max(
      counts[node],
      remoteCounts[node]
    )

value():
  return sum(counts.values())`}
          </pre>
        </ExpandableSection>

        <ExpandableSection title="Why This Works">
          <p className="mb-2">
            The <strong>max function</strong> is the key. Because max is commutative,
            associative, and idempotent, applying merges in any order produces the same result.
          </p>
          <p className="mb-2">
            Unlike Operational Transformation (OT), CRDTs need <strong>no transformation</strong> of
            operations. OT requires a central server to order and transform concurrent edits.
            CRDTs achieve correctness through mathematical properties alone.
          </p>
          <p>
            <strong>Bandwidth:</strong> ~150 bytes per CRDT operation vs ~50 bytes for OT.
            CRDTs trade slightly more bandwidth for simpler, provably correct convergence.
          </p>
        </ExpandableSection>

        <ExpandableSection title="Real-World Uses">
          <ul className="space-y-1">
            <li>• <strong>Like counters</strong> — social media (Facebook, Twitter)</li>
            <li>• <strong>View counters</strong> — analytics and streaming platforms</li>
            <li>• <strong>Distributed databases</strong> — Riak, Redis CRDT, Cassandra counters</li>
            <li>• <strong>Collaborative editing</strong> — Figma, Apple Notes</li>
          </ul>
        </ExpandableSection>

        <ExpandableSection title="Learning Objectives">
          <ul className="space-y-1">
            {scenario.learningObjectives.map((obj, i) => (
              <li key={i}>• {obj}</li>
            ))}
          </ul>
        </ExpandableSection>

        <ExpandableSection title="Learn More">
          <ul className="space-y-1">
            <li>
              <a href="https://crdt.tech/" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                crdt.tech — CRDT resources
              </a>
            </li>
            <li>
              <a href="https://hal.inria.fr/inria-00555588" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                Shapiro et al. — Original CRDT paper
              </a>
            </li>
            <li>
              <a href="https://arxiv.org/abs/1805.06358" className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                Kleppmann — CRDTs and Networks
              </a>
            </li>
          </ul>
        </ExpandableSection>
      </div>
    </aside>
  )
}

export default SidePanel
