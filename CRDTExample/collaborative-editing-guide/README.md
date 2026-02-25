# Collaborative Editing Technologies Guide

A comprehensive guide to understanding real-time collaborative editing technologies, including SSE, WebSockets, CRDTs, and Operational Transformation (OT).

## Contents

1. [Communication Protocols](./01-communication-protocols.md)
   - Server-Sent Events (SSE)
   - WebSockets
   - When to use each

2. [CRDTs (Conflict-free Replicated Data Types)](./02-crdts.md)
   - What are CRDTs
   - Common CRDT types
   - Operation-based vs State-based
   - Real-world applications

3. [Operational Transformation (OT)](./03-operational-transformation.md)
   - How OT works
   - Transformation rules
   - Server orchestration
   - Client-side logic

4. [OT vs CRDT Comparison](./04-ot-vs-crdt.md)
   - Core differences
   - Complexity comparison
   - Network efficiency
   - When to use which

5. [Implementation Examples](./05-implementation-examples.md)
   - Code samples
   - Real-world patterns
   - Best practices

## Quick Reference

### Technology Selection

**Use SSE when:**
- Server pushes updates to clients only
- Simple notification systems
- Live feeds, dashboards

**Use WebSockets when:**
- Bidirectional communication needed
- Chat, gaming, collaborative editing
- Real-time data exchange

**Use CRDT when:**
- Offline support required
- Peer-to-peer architecture
- Strong consistency guarantees
- Mobile/distributed systems

**Use OT when:**
- Central server exists
- Low bandwidth critical
- Real-time latency critical
- Simple text editing

## Real-World Examples

- **Google Docs**: OT
- **Figma**: CRDT
- **Notion**: Hybrid (CRDT + OT)
- **Apple Notes**: CRDT
- **Discord**: WebSockets + CRDT

## Key Takeaways

1. **CRDTs** are mathematically proven correct and simpler to implement than OT
2. **OT** uses less bandwidth but requires complex transformation logic
3. **Modern trend** is toward CRDTs for new applications
4. **Network calls** are similar for both, but CRDT messages are 2-3x larger
5. **Offline support** is natural with CRDTs, difficult with OT

---

Created: 2026-01-23
