package com.kvstore.storage.compaction;

import com.kvstore.storage.Entry;
import com.kvstore.storage.sstable.SSTableMetadata;
import com.kvstore.storage.sstable.SSTableReader;
import com.kvstore.storage.sstable.SSTableWriter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

public class SizeTieredCompaction implements CompactionStrategy {

    private static final Logger log = LoggerFactory.getLogger(SizeTieredCompaction.class);

    private final int threshold;

    public SizeTieredCompaction(int threshold) {
        this.threshold = threshold;
    }

    @Override
    public boolean shouldCompact(List<SSTableReader> levelTables) {
        return levelTables.size() >= threshold;
    }

    @Override
    public CompactionResult compact(List<SSTableReader> tables, Path dataDir,
                                     int targetLevel, int nextId, double bloomFpRate) throws IOException {
        log.info("Compacting {} SSTables to level {}", tables.size(), targetLevel);

        // K-way merge using priority queue
        // Each element: (key, entry, iteratorIndex)
        PriorityQueue<MergeEntry> pq = new PriorityQueue<>((a, b) -> {
            int cmp = a.key.compareTo(b.key);
            if (cmp != 0) return cmp;
            return Long.compare(b.entry.timestamp(), a.entry.timestamp()); // newest first for same key
        });

        List<Iterator<Map.Entry<String, Entry>>> iterators = new ArrayList<>();
        for (SSTableReader reader : tables) {
            Iterator<Map.Entry<String, Entry>> it = reader.iterator();
            iterators.add(it);
            if (it.hasNext()) {
                Map.Entry<String, Entry> e = it.next();
                pq.offer(new MergeEntry(e.getKey(), e.getValue(), iterators.size() - 1));
            }
        }

        // Merge into sorted list, keeping only newest entry per key
        List<Map.Entry<String, Entry>> merged = new ArrayList<>();
        String lastKey = null;

        while (!pq.isEmpty()) {
            MergeEntry me = pq.poll();

            // Advance the iterator this entry came from
            Iterator<Map.Entry<String, Entry>> it = iterators.get(me.iteratorIndex);
            if (it.hasNext()) {
                Map.Entry<String, Entry> next = it.next();
                pq.offer(new MergeEntry(next.getKey(), next.getValue(), me.iteratorIndex));
            }

            // Skip duplicate keys (we already have the newest due to PQ ordering)
            if (me.key.equals(lastKey)) continue;
            lastKey = me.key;

            // Drop tombstones during compaction (no older versions exist below)
            if (!me.entry.isTombstone()) {
                merged.add(new AbstractMap.SimpleImmutableEntry<>(me.key, me.entry));
            }
        }

        int totalEntries = merged.size();
        SSTableWriter writer = new SSTableWriter();
        SSTableMetadata meta = writer.write(merged.iterator(), dataDir, targetLevel, nextId,
                totalEntries, bloomFpRate);
        SSTableReader reader = new SSTableReader(meta);

        // Delete old SSTable files
        for (SSTableReader old : tables) {
            SSTableMetadata om = old.getMetadata();
            Files.deleteIfExists(om.dataPath());
            Files.deleteIfExists(om.indexPath());
            Files.deleteIfExists(om.bloomPath());
        }

        log.info("Compaction complete: {} entries merged into L{}/{}", totalEntries,
                targetLevel, String.format("%06d", nextId));
        return new CompactionResult(reader, meta, tables);
    }

    private record MergeEntry(String key, Entry entry, int iteratorIndex) {}
}
