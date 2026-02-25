package com.kvstore.storage.sstable;

import com.google.common.hash.BloomFilter;
import com.google.common.hash.Funnels;
import com.kvstore.storage.Entry;
import com.kvstore.storage.memtable.SkipListMemtable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class SSTableWriterTest {

    @TempDir Path tmp;

    private SSTableMetadata flush(SkipListMemtable table, int id) throws Exception {
        return new SSTableWriter().write(table.iterator(), tmp, 0, id,
                table.entryCount(), 0.01);
    }

    @Test
    void writesThreeFiles() throws Exception {
        SkipListMemtable table = memtableWith(100);
        SSTableMetadata meta = flush(table, 1);
        assertThat(meta.dataPath().toFile()).exists();
        assertThat(meta.indexPath().toFile()).exists();
        assertThat(meta.bloomPath().toFile()).exists();
    }

    @Test
    void entryCountHeader() throws Exception {
        SkipListMemtable table = memtableWith(100);
        SSTableMetadata meta = flush(table, 1);
        try (DataInputStream in = new DataInputStream(new FileInputStream(meta.dataPath().toFile()))) {
            assertThat(in.readInt()).isEqualTo(100);
        }
    }

    @Test
    void metadataCorrectness() throws Exception {
        SkipListMemtable table = new SkipListMemtable();
        table.put("apple", Entry.put("a".getBytes(), 1));
        table.put("zebra", Entry.put("z".getBytes(), 2));
        SSTableMetadata meta = flush(table, 1);
        assertThat(meta.entryCount()).isEqualTo(2);
        assertThat(meta.minKey()).isEqualTo("apple");
        assertThat(meta.maxKey()).isEqualTo("zebra");
        assertThat(meta.fileSize()).isGreaterThan(0);
    }

    @Test
    void tombstonesWritten() throws Exception {
        SkipListMemtable table = new SkipListMemtable();
        table.put("k1", Entry.put("v1".getBytes(), 1));
        table.delete("k2", 2);
        SSTableMetadata meta = flush(table, 1);
        assertThat(meta.entryCount()).isEqualTo(2);
    }

    @Test
    void sparseIndexEntries() throws Exception {
        SkipListMemtable table = memtableWith(640);
        SSTableMetadata meta = flush(table, 1);
        try (DataInputStream in = new DataInputStream(new FileInputStream(meta.indexPath().toFile()))) {
            int totalEntries = in.readInt();
            int indexEntries = in.readInt();
            assertThat(totalEntries).isEqualTo(640);
            assertThat(indexEntries).isEqualTo(10); // 640 / 64
        }
    }

    @Test
    @SuppressWarnings("UnstableApiUsage")
    void bloomFilterContainsAllKeys() throws Exception {
        SkipListMemtable table = memtableWith(1000);
        SSTableMetadata meta = flush(table, 1);
        BloomFilter<CharSequence> bloom;
        try (InputStream in = new BufferedInputStream(new FileInputStream(meta.bloomPath().toFile()))) {
            bloom = BloomFilter.readFrom(in, Funnels.stringFunnel(StandardCharsets.UTF_8));
        }
        for (int i = 0; i < 1000; i++) {
            assertThat(bloom.mightContain("key" + String.format("%04d", i))).isTrue();
        }
    }

    @Test
    @SuppressWarnings("UnstableApiUsage")
    void bloomFilterRejectsNonExistent() throws Exception {
        SkipListMemtable table = memtableWith(1000);
        SSTableMetadata meta = flush(table, 1);
        BloomFilter<CharSequence> bloom;
        try (InputStream in = new BufferedInputStream(new FileInputStream(meta.bloomPath().toFile()))) {
            bloom = BloomFilter.readFrom(in, Funnels.stringFunnel(StandardCharsets.UTF_8));
        }
        int falsePositives = 0;
        for (int i = 0; i < 1000; i++) {
            if (bloom.mightContain("nonexistent" + i)) falsePositives++;
        }
        assertThat(falsePositives).isLessThan(30); // ~1% FP rate, generous margin
    }

    private SkipListMemtable memtableWith(int n) {
        SkipListMemtable table = new SkipListMemtable();
        for (int i = 0; i < n; i++) {
            table.put("key" + String.format("%04d", i), Entry.put(("val" + i).getBytes(), i));
        }
        return table;
    }
}
