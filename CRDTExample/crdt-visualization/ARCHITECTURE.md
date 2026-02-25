# CRDT Interactive Visualization Platform - Architecture

## Project Overview
An educational web application that helps developers understand Conflict-free Replicated Data Types (CRDTs) through interactive, animated visualizations.

## Technology Stack
- **Build Tool**: Vite
- **Framework**: React 19
- **Language**: TypeScript (strict mode)
- **Styling**: TailwindCSS v4
- **Animation**: Framer Motion
- **Data Utilities**: D3.js (d3-scale, d3-interpolate)
- **Testing**: Vitest + React Testing Library

## Directory Structure

```
src/
├── components/          # React UI components
│   ├── Layout components (AppLayout, Header, VisualizationArea)
│   ├── Node components (NodeDisplay, NodesContainer)
│   ├── Control components (PlaybackControls, Timeline)
│   └── Panel components (SidePanel sections)
│
├── contexts/            # React Context providers
│   └── CRDTContext - Global state management
│
├── crdt/                # CRDT implementations
│   ├── GCounter - Grow-only counter
│   ├── LWWRegister - Last-Write-Wins register
│   └── ORSet - Observed-Remove set
│
├── hooks/               # Custom React hooks
│   └── Reusable stateful logic
│
├── scenarios/           # Scenario definitions
│   ├── gCounterScenarios - G-Counter scenarios
│   ├── lwwRegisterScenarios - LWW-Register scenarios
│   └── orSetScenarios - OR-Set scenarios
│
├── types/               # TypeScript type definitions
│   ├── crdt.ts - CRDT types
│   ├── message.ts - Message types
│   ├── scenario.ts - Scenario types
│   ├── visualization.ts - Visualization types
│   └── index.ts - Barrel export
│
└── utils/               # Utility functions
    ├── messageGenerator - Operation ID generation
    ├── operationMetadata - Metadata enrichment
    ├── constants - Application constants
    └── index.ts - Barrel export
```

## Architecture Principles

### Separation of Concerns
- **UI Layer** (components): Presentation and user interaction
- **State Layer** (contexts): Global state management
- **Logic Layer** (crdt): Core CRDT algorithms
- **Data Layer** (scenarios): Pre-defined demonstration data
- **Type Layer** (types): Type safety and contracts
- **Utility Layer** (utils): Shared helper functions

### Path Aliases
Configured for clean imports:
- `@/*` → `./src/*`
- `@/components/*` → `./src/components/*`
- `@/types/*` → `./src/types/*`
- `@/utils/*` → `./src/utils/*`
- `@/crdt/*` → `./src/crdt/*`
- `@/contexts/*` → `./src/contexts/*`
- `@/hooks/*` → `./src/hooks/*`
- `@/scenarios/*` → `./src/scenarios/*`

### Import Patterns
```typescript
// Prefer barrel exports for types and utils
import { OperationId, NodeId } from '@/types'
import { generateOperationId } from '@/utils'

// Direct imports for specific modules
import { GCounter } from '@/crdt/GCounter'
import { useCRDT } from '@/contexts/CRDTContext'
```

## Data Flow

```
Scenarios → CRDTContext → Components → User Interaction
    ↓           ↓              ↓
  CRDT      State Mgmt    Visualization
  Logic     + Playback    + Animation
```

1. **Scenarios** define pre-programmed CRDT operations
2. **CRDTContext** manages current scenario, playback state, and node states
3. **Components** render visualization and respond to user input
4. **CRDT implementations** provide operation logic and state management
5. **Animations** visualize state changes and message passing

## Key Design Decisions

### CRDT Implementation
- Operation-based (CmRDT) for clearer educational value
- Complete operation history tracking for playback
- State snapshots before/after each operation
- Unique operation IDs: `${nodeId}-${timestamp}-${counter}`

### Message Structure
- ~150 bytes per CRDT operation (vs ~50 bytes for OT)
- Rich metadata for visualization (colors, durations, descriptions)
- Message envelopes track lifecycle (sent, in-transit, delivered)

### Visualization Approach
- 3 nodes for all scenarios
- 4 scenario types per CRDT (Basic, Concurrent, Chain, Partition)
- Node colors: Green (#4CAF50), Blue (#2196F3), Orange (#FF9800)
- Animation timing: 1-2 seconds per operation

### Testing Strategy
- Unit tests for CRDT logic (commutativity, convergence)
- Component tests for UI interactions
- Test files excluded from production build

## Development Workflow

1. **Setup**: Install dependencies, configure tools
2. **Structure**: Create directory organization
3. **Types**: Define TypeScript interfaces
4. **CRDT**: Implement core CRDT logic with tests
5. **Scenarios**: Create demonstration scenarios
6. **Components**: Build UI components
7. **Context**: Implement state management
8. **Integration**: Wire everything together
9. **Polish**: Animations, styling, documentation

## Future Extensibility

### Adding New CRDT Types
1. Create implementation in `src/crdt/`
2. Define scenarios in `src/scenarios/`
3. Add types to `src/types/crdt.ts`
4. Update context to support new type
5. Create visualization components

### Adding New Scenarios
1. Define scenario in appropriate file
2. Include complete operation metadata
3. Add to scenario selector
4. Test convergence behavior

## References
- Design Document: `.sop/planning/design/detailed-design.md`
- Implementation Plan: `.sop/planning/implementation/plan.md`
- Research Documents: `.sop/planning/research/`
