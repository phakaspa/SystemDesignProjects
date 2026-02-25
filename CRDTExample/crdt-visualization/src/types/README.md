# TypeScript Types

This directory contains TypeScript type definitions and interfaces.

## Purpose
Centralized type definitions for the entire application, ensuring type safety and consistency.

## Organization
- `crdt.ts` - CRDT-related types (OperationId, NodeId, StateSnapshot)
- `message.ts` - Message and operation metadata types
- `scenario.ts` - Scenario and operation types
- `visualization.ts` - Visualization-specific types
- `index.ts` - Barrel export for all types

## Naming Conventions
- Use PascalCase for type and interface names
- Use descriptive names that indicate purpose
- Group related types in the same file
- Export all types through index.ts

## Usage Pattern
```typescript
// Import from barrel export
import { OperationId, NodeId, StateSnapshot } from '@/types'

// Or import specific file
import { MessageEnvelope } from '@/types/message'
```

## Best Practices
- Prefer interfaces for object shapes
- Use type aliases for unions and primitives
- Document complex types with JSDoc comments
- Keep types DRY (Don't Repeat Yourself)
