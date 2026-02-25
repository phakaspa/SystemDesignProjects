package com.kvstore.storage.lsm;

import com.kvstore.config.Config;
import com.kvstore.storage.*;
import com.kvstore.storage.compaction.CompactionResult;
import com.kvstore.storage.compaction.SizeTieredCompaction;
import com.kvstore.storage.memtable.Memtable;
import com.kvstore.storage.memtable.SkipListMemtable;
import com.kvstore.storage.sstable.SSTableMetadata;
import com.kvstore.storage.sstable.SSTableReader;
import com.kvstore.storage.sstable.SSTableWriter;
import com.kvstore.storage.wal.WalReader;
import com.kvstore.storage.wal.WalWriter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class LSMTree implements StorageEngine {

    private static final Logger log = LoggerFactory.getLogger(LSMTree.class);

    private final Config config;
    private volatile Memtable mutableMemtable;
    private final CopyOnWriteArrayList<Memtable> immutableMemtables = new CopyOnWriteArrayList<>();
    @SuppressWarnings("unchecked")
    private final CopyOnWriteArrayList<SSTableReader>[] levels;
    private volatile WalWriter activeWal;
    private final AtomicInteger sequenceNumber;
    private final Manifest manifest;
    private final ExecutorService flushExecutor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "lsm-flush");
        t.setDaemon(true);
        return t;
    });
    private final ExecutorService compactExecutor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "lsm-compact");
        t.setDaemon(true);
        return t;
    });
    private final SSTableWriter sstableWriter = new SSTableWriter();
    private final SizeTieredCompaction compaction;

    @SuppressWarnings("unchecked")
    public LSMTree(Config config) throws IOException {
        this.config = config;
        this.levels = new CopyOnWriteArrayList[config.getMaxLevels()];
        for (int i = 0; i < config.getMaxLevels(); i++) {
            levels[i] = new CopyOnWriteArrayList<>();
        }

        Files.createDirectories(config.getDataDir().resolve("wal"));
        Files.createDirectories(config.getDataDir().resolve("sstables"));

        this.manifest = new Manifest(config.getDataDir());
        this.compaction = new SizeTieredCompaction(config.getCompactionLevelThreshold());
        Manifest.ManifestData data = manifest.read();
        this.sequenceNumber = new AtomicInteger(data.sequenceNumber);

        // Recover SSTables from manifest
        for (Map.Entry<String, List<Manifest.SSTableEntry>> entry : data.levels.entrySet()) {
            int lvl = Integer.parseInt(entry.getKey());
            if (lvl < config.getMaxLevels()) {
                for (Manifest.SSTableEntry se : entry.getValue()) {
                    try {
                        levels[lvl].add(new SSTableReader(se.toMetadata()));
                    } catch (IOException e) {
                        log.warn("Failed to load SSTable {}: {}", se.dataFile, e.getMessage());
                    }
                }
            }
        }

        // Replay WAL files
        this.mutableMemtable = new SkipListMemtable();
        Path walDir = config.getDataDir().resolve("wal");
        if (Files.exists(walDir)) {
            try (DirectoryStream<Path> stream = Files.newDirectoryStream(walDir, "*.wal")) {
                for (Path walPath : stream) {
                    List<Map.Entry<String, Entry>> entries = WalReader.replay(walPath);
                    for (Map.Entry<String, Entry> e : entries) {
                        mutableMemtable.put(e.getKey(), e.getValue());
                    }
                    log.info("Replayed WAL {} ({} entries)", walPath.getFileName(), entries.size());
                }
            }
        }

        this.activeWal = newWal();
        log.info("LSMTree opened: {} SSTables, {} WAL entries recovered",
                totalSSTables(), mutableMemtable.entryCount());
    }

    @Override
    public void put(String key, byte[] value) {
        validateKey(key);
        validateValue(value);
        Entry entry = Entry.put(value, System.nanoTime());
        try {
            doWrite(key, entry);
        } catch (IOException e) {
            throw new RuntimeException("WAL write failed", e);
        }
    }

    @Override
    public byte[] get(String key) {
        // 1. Mutable memtable
        Entry e = mutableMemtable.get(key);
        if (e != null) return e.isTombstone() ? null : e.value();

        // 2. Immutable memtables (newest first)
        List<Memtable> immutables = new ArrayList<>(immutableMemtables);
        for (int i = immutables.size() - 1; i >= 0; i--) {
            e = immutables.get(i).get(key);
            if (e != null) return e.isTombstone() ? null : e.value();
        }

        // 3. SSTables level by level, newest first within each level
        for (CopyOnWriteArrayList<SSTableReader> level : levels) {
            List<SSTableReader> readers = new ArrayList<>(level);
            for (int i = readers.size() - 1; i >= 0; i--) {
                try {
                    e = readers.get(i).get(key);
                    if (e != null) return e.isTombstone() ? null : e.value();
                } catch (IOException ex) {
                    log.error("SSTable read failed for key {}", key, ex);
                }
            }
        }
        return null;
    }

    @Override
    public void delete(String key) {
        validateKey(key);
        Entry entry = Entry.delete(System.nanoTime());
        try {
            doWrite(key, entry);
        } catch (IOException e) {
            throw new RuntimeException("WAL write failed", e);
        }
    }

    @Override
    public void shutdown() {
        try {
            if (mutableMemtable.entryCount() > 0) {
                flushMemtable();
            }
            flushExecutor.shutdown();
            flushExecutor.awaitTermination(30, TimeUnit.SECONDS);
            compactExecutor.shutdown();
            compactExecutor.awaitTermination(30, TimeUnit.SECONDS);
            activeWal.close();
            // Clean up WAL files after final flush
            Path walDir = config.getDataDir().resolve("wal");
            if (Files.exists(walDir)) {
                try (DirectoryStream<Path> stream = Files.newDirectoryStream(walDir, "*.wal")) {
                    for (Path p : stream) Files.deleteIfExists(p);
                }
            }
        } catch (Exception e) {
            log.error("Error during shutdown", e);
        }
    }

    @Override
    public void close() { shutdown(); }

    public CopyOnWriteArrayList<SSTableReader>[] getLevels() { return levels; }
    public AtomicInteger getSequenceNumber() { return sequenceNumber; }
    public Config getConfig() { return config; }
    public Manifest getManifest() { return manifest; }

    void writeManifest() throws IOException {
        Manifest.ManifestData data = new Manifest.ManifestData();
        data.sequenceNumber = sequenceNumber.get();
        for (int i = 0; i < levels.length; i++) {
            List<Manifest.SSTableEntry> entries = new ArrayList<>();
            for (SSTableReader r : levels[i]) {
                entries.add(Manifest.SSTableEntry.from(r.getMetadata()));
            }
            if (!entries.isEmpty()) {
                data.levels.put(String.valueOf(i), entries);
            }
        }
        manifest.write(data);
    }

    private synchronized void doWrite(String key, Entry entry) throws IOException {
        activeWal.append(key, entry);
        mutableMemtable.put(key, entry);
        maybeFlush();
    }

    private void maybeFlush() {
        if (mutableMemtable.estimatedSizeBytes() >= config.getMemtableSizeThreshold()
                || mutableMemtable.entryCount() >= config.getMemtableCountThreshold()) {
            flushMemtable();
        }
    }

    private void flushMemtable() {
        Memtable frozen = mutableMemtable;
        WalWriter oldWal = activeWal;
        immutableMemtables.add(frozen);

        mutableMemtable = new SkipListMemtable();
        try {
            activeWal = newWal();
        } catch (IOException e) {
            throw new RuntimeException("Failed to create new WAL", e);
        }

        flushExecutor.submit(() -> {
            try {
                int id = sequenceNumber.getAndIncrement();
                SSTableMetadata meta = sstableWriter.write(
                        frozen.iterator(), config.getDataDir(), 0, id,
                        frozen.entryCount(), config.getBloomFilterFpRate());
                SSTableReader reader = new SSTableReader(meta);
                levels[0].add(reader);
                immutableMemtables.remove(frozen);
                oldWal.delete();
                writeManifest();
                log.info("Flushed SSTable L0/{} ({} entries)", String.format("%06d", id), meta.entryCount());
                maybeCompact();
            } catch (IOException e) {
                log.error("Flush failed", e);
            }
        });
    }

    private void maybeCompact() {
        for (int lvl = 0; lvl < levels.length - 1; lvl++) {
            if (compaction.shouldCompact(levels[lvl])) {
                int level = lvl;
                compactExecutor.submit(() -> {
                    try {
                        List<SSTableReader> tables = new ArrayList<>(levels[level]);
                        int id = sequenceNumber.getAndIncrement();
                        CompactionResult result = compaction.compact(
                                tables, config.getDataDir(), level + 1, id,
                                config.getBloomFilterFpRate());
                        levels[level].removeAll(result.compactedTables());
                        levels[level + 1].add(result.mergedReader());
                        writeManifest();
                    } catch (IOException e) {
                        log.error("Compaction failed at level {}", level, e);
                    }
                });
            }
        }
    }

    private WalWriter newWal() throws IOException {
        Path walPath = config.getDataDir().resolve("wal")
                .resolve(String.format("%06d.wal", sequenceNumber.get()));
        return new WalWriter(walPath, config.getWalFlushBatchSize());
    }

    private int totalSSTables() {
        int total = 0;
        for (CopyOnWriteArrayList<SSTableReader> level : levels) total += level.size();
        return total;
    }

    private void validateKey(String key) {
        if (key.getBytes(StandardCharsets.UTF_8).length > config.getMaxKeySize()) {
            throw new KeyTooLargeException("Key exceeds max size of " + config.getMaxKeySize() + " bytes");
        }
    }

    private void validateValue(byte[] value) {
        if (value.length > config.getMaxValueSize()) {
            throw new ValueTooLargeException("Value exceeds max size of " + config.getMaxValueSize() + " bytes");
        }
    }
}
