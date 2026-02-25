# Communication Protocols: SSE vs WebSockets

## Core Difference

The fundamental difference is **communication direction**:

### Server-Sent Events (SSE)
- **Unidirectional**: Server → Client only
- Client makes HTTP request, server keeps connection open and pushes updates
- Client cannot send data over the same connection (must use separate HTTP requests)
- Simpler protocol, built on HTTP
- Automatic reconnection built-in
- Text-based (UTF-8)

### WebSockets
- **Bidirectional**: Client ↔ Server (full-duplex)
- Both sides can send messages anytime over single persistent connection
- Separate protocol (ws:// or wss://), upgrades from HTTP
- More complex, requires manual reconnection logic
- Binary or text data

## Simple Analogy

- **SSE** = Radio broadcast (you listen)
- **WebSockets** = Phone call (both talk)

## When to Use

### Use SSE When:
✅ Server pushes updates to clients
✅ Simple notification systems
✅ Live feeds (stock tickers, news feeds)
✅ Monitoring dashboards
✅ Server-side events only

**Examples:**
- Stock price updates
- News feeds
- Server monitoring dashboards
- Social media notifications
- Live sports scores

### Use WebSockets When:
✅ Bidirectional communication needed
✅ Chat applications
✅ Gaming
✅ Collaborative editing
✅ Real-time data exchange in both directions

**Examples:**
- Chat applications
- Multiplayer games
- Collaborative document editing
- Real-time trading platforms
- Video conferencing signaling

## Technical Comparison

| Feature | SSE | WebSockets |
|---------|-----|------------|
| Direction | Unidirectional | Bidirectional |
| Protocol | HTTP | ws:// or wss:// |
| Reconnection | Automatic | Manual |
| Data Format | Text (UTF-8) | Text or Binary |
| Browser Support | Good (except IE) | Excellent |
| Complexity | Simple | More complex |
| Overhead | Lower | Higher (initial handshake) |
| Firewall/Proxy | Better compatibility | Can be blocked |

## Code Examples

### SSE Example

```javascript
// Client
const eventSource = new EventSource('/api/events');

eventSource.onmessage = (event) => {
  console.log('Received:', event.data);
};

eventSource.onerror = (error) => {
  console.error('SSE error:', error);
  // Automatic reconnection
};

// Server (Node.js)
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  // Send updates
  setInterval(() => {
    res.write(`data: ${JSON.stringify({time: Date.now()})}\n\n`);
  }, 1000);
});
```

### WebSocket Example

```javascript
// Client
const ws = new WebSocket('ws://localhost:8080');

ws.onopen = () => {
  console.log('Connected');
  ws.send('Hello Server!');
};

ws.onmessage = (event) => {
  console.log('Received:', event.data);
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};

ws.onclose = () => {
  console.log('Disconnected');
  // Manual reconnection needed
};

// Server (Node.js with ws library)
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    console.log('Received:', message);
    ws.send('Hello Client!');
  });
});
```

## Decision Tree

```
Do you need bidirectional communication?
├─ NO → Use SSE
│   └─ Server pushes updates only
│
└─ YES → Use WebSockets
    └─ Both client and server send messages
```

## Best Practices

### SSE Best Practices
- Use for server-to-client updates only
- Implement proper error handling
- Consider connection limits (browsers limit concurrent SSE connections)
- Use HTTP/2 for better performance

### WebSocket Best Practices
- Implement reconnection logic
- Use heartbeat/ping-pong to detect dead connections
- Handle connection state properly
- Consider using a library (Socket.io, ws) for production
- Implement proper authentication
- Use wss:// (secure WebSockets) in production

## Summary

**SSE**: Simple, unidirectional, automatic reconnection, HTTP-based
**WebSockets**: Complex, bidirectional, manual reconnection, separate protocol

Choose based on your communication pattern needs.
