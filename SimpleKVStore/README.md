# Simple KV Store

A single-server key-value database using a Log-Structured Merge Tree (LSM Tree) storage engine, built in Java 21. This is a learning project focused on understanding storage engine internals.

## Features

- **LSM Tree storage engine** — memtable, WAL, SSTables, and compaction
- **Bloom filters** — Guava-based, 1% false positive rate, skips unnecessary disk reads
- **Sparse indexes** — binary search for fast SSTable key lookups
- **Size-tiered compaction** — k-way merge with tombstone cleanup
- **Crash recovery** — JSON manifest with atomic writes + WAL replay on startup
- **REST API** — Javalin with Java 21 virtual threads
- **Interactive CLI** — REPL client over HTTP

## Quick Start

```bash
# Build
./gradlew build

# Install distribution
./gradlew installDist

# Start server (port 7000)
./build/install/simple-kv-store/bin/simple-kv-store

# Start with interactive CLI
./build/install/simple-kv-store/bin/simple-kv-store --cli
```

## API

| Method | Path | Description | Success | Error |
|--------|------|-------------|---------|-------|
| PUT | `/key/{id}` | Insert or update a key | 201 | 400, 500 |
| GET | `/key/{id}` | Retrieve a value by key | 200 | 404, 500 |
| DELETE | `/key/{id}` | Remove a key (tombstone) | 200 | 500 |

Error responses are JSON: `{"error": "CODE", "message": "..."}`.

```bash
# Put a value
curl -X PUT localhost:7000/key/hello -d "world"

# Get a value
curl localhost:7000/key/hello

# Delete a key
curl -X DELETE localhost:7000/key/hello

# Key not found
curl localhost:7000/key/hello   # → 404
```

## CLI

```
kvstore> put greeting hello
201 Created
kvstore> get greeting
200 OK: hello
kvstore> delete greeting
200 OK
kvstore> get greeting
404 {"error":"KEY_NOT_FOUND","message":"Key not found: greeting"}
kvstore> exit
```

## Configuration

All settings have sensible defaults. Override programmatically via `Config.builder()` or via a `.properties` file with `Config.fromProperties(path)`.

| Setting | Property Key | Default |
|---------|-------------|---------|
| Data directory | `data.dir` | `~/.kvstore/data` |
| Server port | `server.port` | `7000` |
| Memtable size threshold | `memtable.size.threshold` | `4194304` (4 MB) |
| Memtable count threshold | `memtable.count.threshold` | `10000` |
| Compaction threshold | `compaction.level.threshold` | `4` SSTables/level |
| Bloom filter FP rate | `bloom.filter.fp.rate` | `0.01` (1%) |
| Max key size | `max.key.size` | `1024` (1 KB) |
| Max value size | `max.value.size` | `1048576` (1 MB) |
| WAL flush batch size | `wal.flush.batch.size` | `100` |
| SSTable cache mode | `cache.mode` | `ALL_IN_MEMORY` |
| Max levels | `max.levels` | `7` |

## Architecture

```
Client ──→ Javalin HTTP Server ──→ StorageEngine (LSMTree)
                                        ├── Memtable (ConcurrentSkipListMap)
                                        ├── WAL (FileChannel + batched force)
                                        ├── SSTables (.data + .index + .bloom)
                                        ├── Manifest (JSON, atomic write)
                                        └── Compaction (size-tiered, background)
```

**Write path:** validate key/value → WAL append → memtable insert → flush to SSTable if threshold hit

**Read path:** mutable memtable → immutable memtables (newest first) → SSTables per level (bloom → sparse index → data scan)

**Data directory layout:**
```
~/.kvstore/data/
├── wal/
│   └── 000001.wal
├── sstables/
│   ├── L0/
│   │   ├── 000001.data
│   │   ├── 000001.index
│   │   └── 000001.bloom
│   └── L1/
│       └── ...
└── meta/
    └── manifest.json
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | Java 21 (LTS) |
| Build | Gradle 8.x (Kotlin DSL) |
| HTTP Server | Javalin 6.7.0 |
| Bloom Filters | Guava 33.1.0 |
| JSON | Jackson 2.17.0 |
| Logging | SLF4J + Logback 1.5.6 |
| Testing | JUnit 5 + AssertJ + Javalin TestTools |

## Roadmap

Implemented (P0):
- Core LSM Tree storage engine (memtable, WAL, SSTables, compaction)
- Bloom filters and sparse indexes
- REST API and CLI
- Crash recovery via manifest + WAL replay

Planned (P1):
- TTL support (time-to-live expiration for keys)
- Range scans (iterate keys within a range)
- Batch writes (atomic multi-key operations)
- Leveled compaction (alternative to size-tiered)
- Custom skip list implementation (replace ConcurrentSkipListMap)
- Hand-rolled Bloom filter (replace Guava, as a learning exercise)

## License

This is a personal learning project.
