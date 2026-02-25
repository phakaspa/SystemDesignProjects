package com.kvstore.storage.compaction;

import com.kvstore.storage.Entry;
import com.kvstore.storage.memtable.SkipListMemtable;
import com.kvstore.storage.sstable.SSTableMetadata;
import com.kvstore.storage.sstable.SSTableReader;
import com.kvstore.storage.sstable.SSTableWriter;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;

class SizeTieredCompactionTest {

    @TempDir Path tmp;

    @Test
    void shouldCompactWhenThresholdReached() {
        SizeTieredCompaction c = new SizeTieredCompaction(4);
        List<SSTableReader> tables = new ArrayList<>();
        assertThat(c.shouldCompact(tables)).isFalse();
    }

    @Test
    void mergeOverlappingKeys() throws Exception {
        // Create 4 SSTables with overlapping keys
        List<SSTableReader> tables = new ArrayList<>();
        SSTableWriter writer = new SSTableWriter();

        for (int t = 0; t < 4; t++) {
            SkipListMemtable mem = new SkipListMemtable();
            for (int i = 0; i < 10; i++) {
                String key = "key" + String.format("%03d", i);
                mem.put(key, Entry.put(("v" + t + "-" + i).getBytes(), t * 100L + i));
            }
            SSTableMetadata meta = writer.write(mem.iterator(), tmp, 0, t + 1, 10, 0.01);
            tables.add(new SSTableReader(meta));
        }

        SizeTieredCompaction c = new SizeTieredCompaction(4);
        CompactionResult result = c.compact(tables, tmp, 1, 100, 0.01);

        // Merged SSTable should have 10 unique keys (newest version wins)
        assertThat(result.mergedMetadata().entryCount()).isEqualTo(10);
        assertThat(result.mergedMetadata().level()).isEqualTo(1);

        // Verify newest values
        for (int i = 0; i < 10; i++) {
            Entry e = result.mergedReader().get("key" + String.format("%03d", i));
            assertThat(e).isNotNull();
            assertThat(new String(e.value())).startsWith("v3-"); // table 3 is newest
        }
    }

    @Test
    void tombstonesCleanedDuringCompaction() throws Exception {
        SSTableWriter writer = new SSTableWriter();
        List<SSTableReader> tables = new ArrayList<>();

        // Table 1: put key000
        SkipListMemtable mem1 = new SkipListMemtable();
        mem1.put("key000", Entry.put("val".getBytes(), 1));
        tables.add(new SSTableReader(writer.write(mem1.iterator(), tmp, 0, 1, 1, 0.01)));

        // Table 2: delete key000
        SkipListMemtable mem2 = new SkipListMemtable();
        mem2.put("key000", Entry.delete(2));
        tables.add(new SSTableReader(writer.write(mem2.iterator(), tmp, 0, 2, 1, 0.01)));

        SizeTieredCompaction c = new SizeTieredCompaction(2);
        CompactionResult result = c.compact(tables, tmp, 1, 100, 0.01);

        // Tombstone should be cleaned — key000 should not exist
        assertThat(result.mergedMetadata().entryCount()).isEqualTo(0);
    }

    @Test
    void oldFilesDeletedAfterCompaction() throws Exception {
        SSTableWriter writer = new SSTableWriter();
        List<SSTableReader> tables = new ArrayList<>();

        for (int t = 0; t < 2; t++) {
            SkipListMemtable mem = new SkipListMemtable();
            mem.put("k" + t, Entry.put("v".getBytes(), t));
            SSTableMetadata meta = writer.write(mem.iterator(), tmp, 0, t + 1, 1, 0.01);
            tables.add(new SSTableReader(meta));
        }

        List<Path> oldPaths = new ArrayList<>();
        for (SSTableReader r : tables) {
            oldPaths.add(r.getMetadata().dataPath());
        }

        SizeTieredCompaction c = new SizeTieredCompaction(2);
        c.compact(tables, tmp, 1, 100, 0.01);

        for (Path p : oldPaths) {
            assertThat(p.toFile()).doesNotExist();
        }
    }
}
