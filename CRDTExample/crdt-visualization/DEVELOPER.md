# Developer Guide

Guide for extending the CRDT Visualization Platform with new CRDT types and scenarios.

## Adding a New Scenario

Scenarios are defined in `src/scenarios/`. Each scenario is a `Scenario` object.

### 1. Define the scenario

Add to `src/scenarios/gCounterScenarios.ts` (or create a new file for a different CRDT type):

```typescript
export const myScenario: Scenario = {
  id: 'my-scenario',
  title: 'My Scenario',
  description: 'What this scenario demonstrates',
  initialState: {
    A: { A: 0, B: 0, C: 0 },
    B: { A: 0, B: 0, C: 0 },
    C: { A: 0, B: 0, C: 0 },
  },
  operations: [
    {
      id: 'A-1000-1',           // Format: nodeId-timestamp-counter
      type: 'increment',         // 'increment' or 'merge'
      nodeId: 'A',              // Which node performs the operation
      timestamp: 1000,
      beforeState: { counts: { A: 0, B: 0, C: 0 }, timestamp: 1000 },
      afterState: { counts: { A: 1, B: 0, C: 0 }, timestamp: 1000 },
      changes: [{ nodeId: 'A', before: 0, after: 1 }],
      description: 'Human-readable description',
      visual: {
        color: '#4CAF50',        // Node color (A=green, B=blue, C=orange)
        duration: 1000,          // Animation duration in ms
        highlightNodes: ['A'],   // For merges: include source + destination
      },
    },
    // ... more operations
  ],
  learningObjectives: ['What users will learn'],
  keyConcepts: ['Key concept tags'],
  expectedFinalState: {
    A: { A: 1, B: 0, C: 0 },
    B: { A: 1, B: 0, C: 0 },
    C: { A: 1, B: 0, C: 0 },
  },
}
```

### 2. Add to allScenarios array

```typescript
export const allScenarios: Scenario[] = [..., myScenario]
```

The Header scenario selector automatically picks up all entries in `allScenarios`.

### 3. Key rules for operations

- `beforeState` must match the node's state before the operation
- `afterState` must match the node's state after the operation
- `changes` lists which per-node counts changed (used for amber diff highlighting)
- For merge operations, `visual.highlightNodes` must include both source and destination nodes (this drives the message animation)
- Operation IDs should be unique within the scenario

## Adding a New CRDT Type

### 1. Create the CRDT class

Create `src/crdt/MyCRDT.ts` following the GCounter pattern:

```typescript
export class MyCRDT {
  nodeId: string
  state: MyState
  operationHistory: Operation[]

  increment(): Operation { /* ... */ }
  merge(other: MyState): Operation { /* ... */ }
  getValue(): any { /* ... */ }
  getState(): MyState { /* ... */ }
}
```

Required: operation history tracking and state snapshots for visualization.

### 2. Add types

Add to `src/types/crdt.ts`:
- State interface for your CRDT
- Any new operation types

### 3. Create scenarios

Create `src/scenarios/myCRDTScenarios.ts` with at least the Basic scenario. Follow the same `Scenario` interface.

### 4. Update CRDTContext

The context currently assumes G-Counter state shape (`Record<string, number>` counts). For a new CRDT type, you'll need to:
- Generalize `NodeState` to support different state shapes
- Add a CRDT type selector that switches the state management logic
- Update `applyOperation` and `revertToState` for the new type

### 5. Update NodeDisplay

NodeDisplay currently renders per-node counts with bars. For a different CRDT type, create a type-specific display component or make NodeDisplay generic.

## Architecture Overview

```
CRDTContext (state management)
  ├── scenario, operations, currentOperationIndex
  ├── isPlaying, speed
  ├── nodeStates (derived from operations)
  └── actions: step, play, pause, jump, setSpeed, selectScenario

Components read from context:
  Header          → scenario, selectScenario
  NodesContainer  → getNodeState, getCurrentOperation
  NodeDisplay     → counts, isActive, changedKeys (props from NodesContainer)
  MessageAnimation→ getCurrentOperation (renders for merges only)
  Timeline        → operations, currentOperationIndex, jumpToOperation
  PlaybackControls→ all playback actions + speed
  ProgressBar     → operations, currentOperationIndex, jumpToOperation
  SidePanel       → scenario (static content)
  CurrentOperation→ getCurrentOperation (dynamic before/after)
```

## Animation Timing

Defined in `src/utils/constants.ts`:

| Constant | Value | Usage |
|----------|-------|-------|
| `ANIMATION_DURATIONS.operation` | 1000ms | Base duration for increment operations |
| `ANIMATION_DURATIONS.messageTravel` | 1500ms | Message packet travel time |
| `ANIMATION_DURATIONS.stateUpdate` | 500ms | State change animation |
| `ANIMATION_DURATIONS.merge` | 2000ms | Total merge operation time |
| `ANIMATION_DURATIONS.highlight` | 300ms | Node highlight flash |

Auto-play timing per operation type:
- Increment: `operation / speed` = 1000ms at 1x
- Merge: `(operation + messageTravel + stateUpdate) / speed` = 3000ms at 1x

## Node Colors

| Node | Color | Hex |
|------|-------|-----|
| A | Green | #4CAF50 |
| B | Blue | #2196F3 |
| C | Orange | #FF9800 |

## Message Format

Operations use the `MessageEnvelope` type from `src/types/message.ts`:
- `messageId`: unique identifier
- `from`/`to`: source and destination node IDs
- `status`: 'pending' | 'in-transit' | 'delivered'
- `payload`: the Operation object
- `visualMetadata`: animation properties

Message size: ~150 bytes per CRDT operation (vs ~50 bytes for OT).
