# Development Guide

## Prerequisites

- Java 21+ (or let Gradle toolchain download it)
- Gradle 8.x (wrapper included)

## Project Structure

```
src/main/java/com/kvstore/
├── Main.java                          # Entry point (server + optional CLI)
├── config/
│   ├── Config.java                    # Builder pattern, properties file loading
│   └── SSTableCacheMode.java          # ALL_IN_MEMORY, BLOOM_ONLY, NONE
├── storage/
│   ├── StorageEngine.java             # Top-level interface (put/get/delete/shutdown)
│   ├── Entry.java                     # Record: type (PUT/DELETE), value, timestamp
│   ├── KeyNotFoundException.java
│   ├── KeyTooLargeException.java
│   ├── ValueTooLargeException.java
│   ├── memtable/
│   │   ├── Memtable.java             # Interface
│   │   └── SkipListMemtable.java     # ConcurrentSkipListMap implementation
│   ├── wal/
│   │   ├── Wal.java                  # Interface (append/replay/delete/close)
│   │   ├── WalWriter.java            # FileChannel with batched force()
│   │   └── WalReader.java            # Binary replay with truncation recovery
│   ├── sstable/
│   │   ├── SSTableWriter.java        # Writes .data, .index, .bloom files
│   │   ├── SSTableReader.java        # Bloom → sparse index → data scan
│   │   └── SSTableMetadata.java      # Record: id, paths, entryCount, key range
│   ├── compaction/
│   │   ├── CompactionStrategy.java   # Interface
│   │   ├── SizeTieredCompaction.java # K-way merge via priority queue
│   │   └── CompactionResult.java     # Record: merged reader + compacted tables
│   └── lsm/
│       ├── LSMTree.java              # Orchestrator: write/read/flush/compact
│       └── Manifest.java             # JSON persistence, atomic write
├── server/
│   └── KvStoreServer.java            # Javalin routes + exception mapping
└── cli/
    └── CliRepl.java                   # Interactive REPL over HttpClient
```

## Building

```bash
./gradlew build          # Compile + test
./gradlew test           # Tests only
./gradlew clean build    # Clean build
./gradlew run            # Start server
```

## Testing

68 tests across 12 test classes:

```bash
./gradlew test                                          # All tests
./gradlew test --tests "com.kvstore.config.*"           # Config tests only
./gradlew test --tests "com.kvstore.integration.*"      # Integration tests only
./gradlew test --tests "*.LSMTreeTest"                  # Specific class
```

### Test Classes

| Class | Count | What it covers |
|-------|-------|----------------|
| `ConfigTest` | 8 | Builder defaults, custom values, properties file, validation |
| `SkipListMemtableTest` | 9 | CRUD, tombstones, sorted iteration, size tracking, concurrency |
| `WalTest` | 6 | Round-trip, mixed types, empty WAL, truncated recovery, delete |
| `SSTableWriterTest` | 7 | File creation, entry count, metadata, tombstones, index, bloom |
| `SSTableReaderTest` | 6 | Key lookup, bloom rejection, tombstone, scan, range, large SSTable |
| `LSMTreeTest` | 13 | Put/get, delete, flush, version resolution, recovery, manifest |
| `SizeTieredCompactionTest` | 4 | Threshold, merge, tombstone cleanup, file deletion |
| `KvStoreServerTest` | 6 | HTTP status codes with stub engine |
| `BasicOperationsIT` | 4 | PUT+GET, delete, update, large value |
| `PersistenceIT` | 1 | Write → stop → restart → verify |
| `ConcurrencyIT` | 1 | 10 threads × 50 concurrent ops |
| `ErrorHandlingIT` | 3 | 404, 400 (key too large), 400 (value too large) |

### Test Configuration

Integration tests use:
- Random port via `new ServerSocket(0)` to avoid conflicts
- Temp directory via `@TempDir` for isolated data
- Small thresholds (1KB memtable, 10 count) to trigger flushes quickly

## Binary Formats

### WAL Entry

```
┌──────────────┬───────────┬──────────────┬─────┬───────┬─────────────┐
│ Key Size (4B)│ Type (1B) │Val Size (4B) │ Key │ Value │Timestamp(8B)│
└──────────────┴───────────┴──────────────┴─────┴───────┴─────────────┘
Type: 0 = PUT, 1 = DELETE. DELETE entries have val_size = 0.
```

### SSTable Data File (.data)

```
┌─────────────────────────────────────────────┐
│ entry_count (4 bytes)                       │
├─────────────────────────────────────────────┤
│ key_len (4B) | val_len (4B) | type (1B)    │
│ key_bytes | value_bytes | timestamp (8B)    │
├─────────────────────────────────────────────┤
│ ... (sorted by key)                         │
└─────────────────────────────────────────────┘
```

### SSTable Index File (.index)

```
┌─────────────────────────────────────────────┐
│ total_entries (4B) | index_entries (4B)      │
├─────────────────────────────────────────────┤
│ key_len (4B) | key_bytes | offset (8B)      │
│ ... (every 64th key)                        │
└─────────────────────────────────────────────┘
```

### SSTable Bloom File (.bloom)

Serialized via Guava `BloomFilter.writeTo()`.

### Manifest (JSON)

```json
{
  "version": 1,
  "sequenceNumber": 5,
  "levels": {
    "0": [{ "id": 3, "dataFile": "...", "minKey": "a", "maxKey": "z", ... }]
  }
}
```

Updated atomically via write-to-temp-then-rename.

## Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Memtable | `ConcurrentSkipListMap` | Thread-safe, sorted, O(log n) |
| WAL I/O | `FileChannel` + batched `force()` | Configurable durability vs throughput |
| SSTable writes | `BufferedOutputStream` | Bulk sequential, no per-entry durability needed |
| SSTable reads | `RandomAccessFile` | Seek to offset from sparse index |
| Immutable lists | `CopyOnWriteArrayList` | Reads on every query, mutations only on flush/compact |
| Flush/compact | Separate single-thread executors | Non-blocking writes, no contention between flush and compact |
| Manifest | JSON + atomic rename | Human-readable, crash-safe |
| Write lock | `synchronized doWrite()` | Ensures WAL + memtable atomicity |

## Concurrency Model

- **Mutable memtable**: `volatile` reference, swapped atomically during flush
- **Immutable memtable list**: `CopyOnWriteArrayList` — safe for concurrent reads during flush
- **SSTable lists**: `CopyOnWriteArrayList` per level — safe for concurrent reads during compaction
- **WAL writes**: Single writer via `synchronized doWrite()`
- **Flush thread**: Dedicated single-thread executor (`lsm-flush`)
- **Compaction thread**: Dedicated single-thread executor (`lsm-compact`)
- **HTTP requests**: Javalin virtual threads — safe because `get()` is lock-free and `put()`/`delete()` are synchronized

## Adding New Features

### Adding a new storage operation

1. Add method to `StorageEngine` interface
2. Implement in `LSMTree`
3. Add route in `KvStoreServer`
4. Add CLI command in `CliRepl`
5. Write unit test in `LSMTreeTest` + integration test

### Adding a new config option

1. Add field + default to `Config.Builder`
2. Add getter to `Config`
3. Add validation in `Builder.validate()`
4. Add property key mapping in `Config.fromProperties()`
5. Add test case in `ConfigTest`

### Changing the compaction strategy

1. Implement `CompactionStrategy` interface
2. Wire it in `LSMTree` constructor (replace `SizeTieredCompaction`)
3. Write tests in a new test class

## Startup & Shutdown Sequence

**Startup:**
1. Read manifest → discover active SSTables
2. Load bloom filters + sparse indexes into memory
3. Replay WAL files → reconstruct memtable
4. Start HTTP server

**Shutdown:**
1. Flush mutable memtable → SSTable
2. Wait for flush executor to finish
3. Wait for compaction executor to finish
4. Close active WAL
5. Delete WAL files

## Roadmap (P1 Features)

These are planned enhancements for further learning:

| Feature | Description | Complexity |
|---------|-------------|------------|
| TTL support | Time-to-live expiration for keys. Check expiry on read, clean up during compaction | Medium |
| Range scans | `scan(startKey, endKey)` iterating across memtable + SSTables via merge iterator | Medium |
| Batch writes | Atomic multi-key operations — write all-or-nothing to WAL then memtable | Low |
| Leveled compaction | Alternative strategy — each level has non-overlapping key ranges | High |
| Custom skip list | Replace `ConcurrentSkipListMap` with hand-rolled implementation | High |
| Hand-rolled Bloom filter | Replace Guava with `BitSet`-based implementation as a learning exercise | Medium |
