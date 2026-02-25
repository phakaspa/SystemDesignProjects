# Utility Functions

This directory contains utility functions and helper modules.

## Purpose
Reusable utility functions that don't fit into other categories.

## Organization
- `messageGenerator.ts` - Message and operation ID generation
- `operationMetadata.ts` - Operation metadata enrichment
- `constants.ts` - Application constants (colors, durations)
- `index.ts` - Barrel export for utilities

## Naming Conventions
- Use camelCase for function names
- Use descriptive names that indicate purpose
- Group related utilities in the same file
- Export through index.ts for clean imports

## Usage Pattern
```typescript
// Import from barrel export
import { generateOperationId, getNodeColor } from '@/utils'

// Or import specific file
import { NODE_COLORS } from '@/utils/constants'
```

## Best Practices
- Keep functions pure when possible
- Add JSDoc comments for complex utilities
- Include unit tests for all utilities
- Avoid side effects in utility functions
