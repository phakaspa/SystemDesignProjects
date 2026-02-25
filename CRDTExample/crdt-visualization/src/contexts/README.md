# Contexts

This directory contains React Context providers for global state management.

## Purpose
Centralized state management using React Context API for sharing state across components without prop drilling.

## Organization
- **CRDTContext**: Main context for CRDT state, scenarios, and playback control
- Future contexts as needed

## Naming Conventions
- Use PascalCase with "Context" suffix: `CRDTContext.tsx`
- Export both the context and provider
- Include custom hooks for consuming context: `useCRDT()`

## Usage Pattern
```typescript
// In provider file
export const CRDTContext = createContext<CRDTContextType | undefined>(undefined)
export const CRDTProvider: React.FC<Props> = ({ children }) => { ... }
export const useCRDT = () => { ... }

// In consuming component
import { useCRDT } from '@/contexts/CRDTContext'
```
