# Custom Hooks

This directory contains custom React hooks for reusable logic.

## Purpose
Encapsulate reusable stateful logic and side effects that can be shared across components.

## Organization
- Playback control hooks
- Animation hooks
- State management hooks
- Utility hooks

## Naming Conventions
- Use camelCase with "use" prefix: `usePlayback.ts`, `useAnimation.ts`
- One hook per file
- Co-locate tests: `usePlayback.test.ts`

## Usage Pattern
```typescript
// Hook definition
export const usePlayback = () => {
  // Hook logic
  return { play, pause, step, ... }
}

// In component
import { usePlayback } from '@/hooks/usePlayback'
const { play, pause } = usePlayback()
```
