# Scenarios

This directory contains scenario definitions for CRDT visualizations.

## Purpose
Pre-defined scenarios demonstrating different CRDT behaviors and edge cases.

## Scenario Types
For each CRDT type, four scenarios:
1. **Basic**: Independent operations then merge
2. **Concurrent**: Simultaneous operations across nodes
3. **Chain**: Transitive merging (A→B→C)
4. **Partition**: Offline operation then reconnect

## File Organization
- `gCounterScenarios.ts` - G-Counter scenarios
- `lwwRegisterScenarios.ts` - LWW-Register scenarios
- `orSetScenarios.ts` - OR-Set scenarios
- `types.ts` - Scenario type definitions

## Scenario Structure
Each scenario includes:
- Complete operation metadata (IDs, timestamps, states)
- Message passing data
- Visual metadata (colors, durations)
- Learning objectives
- Expected convergence state

## Naming Conventions
- Use camelCase for scenario files
- Export scenarios as named constants
- Include comprehensive operation metadata
