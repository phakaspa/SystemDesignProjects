# Simple Key-Value Database — LSM Tree Storage Engine

## Overview

Build a simple key-value database using an LSM Tree as the underlying storage engine, accessible via CLI and programmatic HTTP clients. Single-server scope — no distributed concurrency.

Reference: https://github.com/x-hansong/TinyKvStore (for inspiration, we aim to go beyond this)

## Core Decisions

### Language: Java
- Better concurrency primitives and performance for a storage engine
- Strong typing helps catch issues early in a system with multiple moving parts (WAL, SSTables, compaction)

### Data Model
- **Keys:** Integer, String, or Timestamp
- **Values:** JSON or String

### LSM Tree Components

| Component | Decision | Rationale |
|---|---|---|
| Memtable | `ConcurrentSkipListMap` (behind a `Memtable` interface) | Thread-safe, sorted, zero implementation overhead. Interface allows swapping to a hand-rolled skip list or red-black tree later for learning |
| WAL | Yes — Write-Ahead Log for crash recovery | Durability is non-negotiable for a real database |
| Bloom Filters | Yes — on each SSTable | Avoids unnecessary disk reads for keys that don't exist |
| Compaction | Size-tiered (start simple) | Easier to implement; leveled compaction can be added later |

### API (P0)
- `GET /key` — retrieve a value
- `PUT /key` — insert or update a value
- `DELETE /key` — remove a value

### API (P1 — Later)
- TTL support
- Range scans
- Batch writes

### Wire Protocol: HTTP
- REST-style API (`PUT /key`, `GET /key`, `DELETE /key`)
- Easy debugging (curl, Postman), every language has an HTTP client
- Performance overhead is negligible at single-server scale — disk I/O is the bottleneck, not protocol overhead
- Traditional databases (MySQL, Postgres, Redis) use custom TCP protocols because they were built in an era when HTTP was genuinely heavy. Newer databases (InfluxDB, Elasticsearch) use HTTP because developer experience wins and the overhead no longer matters for most workloads

### Size Constraints: Configurable
- Memtable flush threshold
- SSTable max size
- Max key/value size
- All driven by configuration, not hardcoded

## Key Architecture Decisions

### 1. Decouple storage engine from transport layer
The storage engine (LSM Tree, memtable, SSTables, WAL) must know nothing about how clients connect. This means:
- A `StorageEngine` interface that the HTTP server calls into
- If we later want to add a raw TCP binary protocol (like MySQL/Postgres use), we layer it alongside HTTP — both call the same storage engine
- Same principle as CockroachDB: Postgres wire protocol for queries, HTTP for admin

### 2. Decouple memtable implementation from LSM Tree
Define a `Memtable` interface with `get`, `put`, `delete`, `iterator`, `size` operations. Start with `ConcurrentSkipListMap`, swap to a custom implementation later without touching any other code.

### 3. Single-server concurrency model
- Concurrent reads and writes via thread-safe memtable
- WAL writes are sequential (single writer)
- Compaction runs on a background thread
- No distributed locking or consensus needed

## Quality Requirements
- Proper inline comments explaining key design decisions
- Structured logging (not `System.out.println`)
- Exception handling with meaningful error messages and context
- Performance-conscious: minimize unnecessary allocations, use buffered I/O for disk operations
