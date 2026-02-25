// Application constants
// Based on research findings

export const NODE_COLORS = {
  node1: '#4CAF50',  // Green
  node2: '#2196F3',  // Blue
  node3: '#FF9800',  // Orange
} as const

export const MESSAGE_SIZE = {
  CRDT_OPERATION: 150,  // bytes
  OT_OPERATION: 50,     // bytes (for comparison)
} as const

export const ANIMATION_DURATIONS = {
  operation: 1000,      // 1 second
  messageTravel: 1500,  // 1.5 seconds
  stateUpdate: 500,     // 0.5 seconds
  merge: 2000,          // 2 seconds
  highlight: 300,       // 0.3 seconds
} as const
