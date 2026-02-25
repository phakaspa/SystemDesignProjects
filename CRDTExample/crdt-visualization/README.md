# CRDT Interactive Visualization Platform

An educational web application that demonstrates how Conflict-free Replicated Data Types (CRDTs) work through interactive, animated visualizations. Watch G-Counter operations, merging, and convergence across three simulated distributed nodes.

## Quick Start

```bash
cd crdt-visualization
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Running Tests

```bash
npm test          # Watch mode
npm run test:run  # Single run (109 tests)
```

## What You'll Learn

This visualization teaches core distributed systems concepts through hands-on exploration:

- **G-Counter CRDT** — A grow-only counter where each node maintains its own count. The total is the sum of all node counts.
- **Commutativity** — Merge order doesn't matter: merge(A, B) = merge(B, A)
- **Convergence** — All nodes eventually reach the same state after receiving all updates
- **Merge by Maximum** — The merge function takes max(local[i], remote[i]) for each node, guaranteeing correctness without coordination

## Scenarios

| Scenario | What It Demonstrates |
|----------|---------------------|
| **Basic** | Independent increments then merge — fundamental G-Counter behavior |
| **Concurrent** | All nodes increment simultaneously — shows commutativity and order independence |
| **Chain** | A→B→C transitive merging — state propagates indirectly through intermediaries |
| **Partition** | Nodes operate offline during network split — automatic reconciliation on reconnect |

## Controls

| Control | Action |
|---------|--------|
| ▶ / ⏸ | Play / Pause auto-advance |
| ◀ / ▶ | Step backward / forward |
| ⏮ / ⏭ | Jump to start / end |
| Speed dropdown | 0.5x, 1x, 2x playback speed |
| Timeline markers | Click to jump to any operation |
| Progress bar | Click to jump to approximate position |

**Keyboard shortcuts:** Space (play/pause), Left/Right (step), Home/End (jump), 1/2/3 (speed)

## Project Structure

```
crdt-visualization/
├── src/
│   ├── components/
│   │   ├── AppLayout.tsx          # Main layout container
│   │   ├── Header.tsx             # Title + scenario selector
│   │   ├── VisualizationArea.tsx   # Nodes + message animation + timeline
│   │   ├── NodeDisplay.tsx         # Single node with animated counters/bars
│   │   ├── NodesContainer.tsx      # 3 nodes + convergence indicator
│   │   ├── MessageAnimation.tsx    # SVG message packets between nodes
│   │   ├── Timeline.tsx            # Operation markers with playhead
│   │   ├── PlaybackControls.tsx    # Buttons + speed + keyboard shortcuts
│   │   ├── ProgressBar.tsx         # Click-to-jump progress bar
│   │   ├── SidePanel.tsx           # Educational content sections
│   │   ├── CurrentOperation.tsx    # Before/after state comparison
│   │   └── ExpandableSection.tsx   # Collapsible section component
│   ├── contexts/
│   │   └── CRDTContext.tsx         # State management (scenario, playback, speed)
│   ├── crdt/
│   │   └── GCounter.ts            # G-Counter implementation with history
│   ├── scenarios/
│   │   └── gCounterScenarios.ts   # All 4 scenario definitions
│   ├── types/
│   │   ├── crdt.ts                # CRDT type definitions
│   │   ├── scenario.ts            # Scenario/Operation/Message types
│   │   └── message.ts             # Message envelope types
│   └── utils/
│       ├── constants.ts           # Colors, sizes, animation durations
│       ├── messageGenerator.ts    # Message creation utilities
│       └── operationMetadata.ts   # Operation enrichment utilities
├── package.json
├── vite.config.ts
├── vitest.config.ts
└── tailwind.config.js
```

## Tech Stack

- **React 19** + TypeScript
- **Framer Motion** — animations (node highlights, counter transitions, message packets)
- **TailwindCSS** — styling
- **Vite** — build tool
- **Vitest** + React Testing Library — 109 tests across 17 test files
- **D3** — scale/interpolation utilities

## Key CRDT Concepts

### Why CRDTs Work

The **max function** is the key to G-Counter correctness. Because `max` is:
- **Commutative**: max(a, b) = max(b, a)
- **Associative**: max(max(a, b), c) = max(a, max(b, c))
- **Idempotent**: max(a, a) = a

...applying merges in any order produces the same result. No central server, no locks, no consensus protocol needed.

### CRDT vs OT

| Property | CRDT | Operational Transformation |
|----------|------|---------------------------|
| Coordination | None required | Central server needed |
| Correctness | Mathematical proof | Complex transformation functions |
| Message size | ~150 bytes | ~50 bytes |
| Complexity | Simple merge function | O(n²) transformation |

## License

Educational project — not licensed for production use.
