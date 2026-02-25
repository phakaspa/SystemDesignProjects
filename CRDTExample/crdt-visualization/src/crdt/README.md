# CRDT Implementations

This directory contains CRDT (Conflict-free Replicated Data Type) implementations.

## Purpose
Core CRDT logic with operation history tracking and state snapshots for visualization.

## CRDT Types
1. **G-Counter** (Priority 1): Grow-only counter with increment and merge operations
2. **LWW-Register** (Priority 2): Last-Write-Wins register with timestamp-based conflict resolution
3. **OR-Set** (Priority 3): Observed-Remove set with unique ID tracking

## File Organization
- `GCounter.ts` - G-Counter implementation
- `LWWRegister.ts` - LWW-Register implementation
- `ORSet.ts` - OR-Set implementation
- `types.ts` - Shared CRDT types and interfaces

## Implementation Requirements
Each CRDT implementation must include:
- Operation history tracking
- State snapshot capture (before/after operations)
- Unique operation ID generation
- Merge logic with change detection
- Comprehensive unit tests

## Naming Conventions
- Use PascalCase for class names
- Use camelCase for methods
- Prefix test files with the implementation name: `GCounter.test.ts`
