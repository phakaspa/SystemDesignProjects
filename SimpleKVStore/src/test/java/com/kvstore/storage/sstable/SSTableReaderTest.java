package com.kvstore.storage.sstable;

import com.kvstore.storage.Entry;
import com.kvstore.storage.memtable.SkipListMemtable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class SSTableReaderTest {

    @TempDir Path tmp;

    private SSTableReader writeAndRead(SkipListMemtable table) throws Exception {
        SSTableMetadata meta = new SSTableWriter().write(
                table.iterator(), tmp, 0, 1, table.entryCount(), 0.01);
        return new SSTableReader(meta);
    }

    @Test
    void getExistingKey() throws Exception {
        SkipListMemtable table = memtableWith(100);
        SSTableReader reader = writeAndRead(table);
        Entry e = reader.get("key0050");
        assertThat(e).isNotNull();
        assertThat(e.isTombstone()).isFalse();
        assertThat(new String(e.value())).isEqualTo("val50");
    }

    @Test
    void getMissingKeyBloomRejects() throws Exception {
        SkipListMemtable table = memtableWith(1000);
        SSTableReader reader = writeAndRead(table);
        // Most non-existent keys should be rejected by bloom
        int nullCount = 0;
        for (int i = 0; i < 100; i++) {
            if (reader.get("nonexistent" + i) == null) nullCount++;
        }
        assertThat(nullCount).isGreaterThan(95);
    }

    @Test
    void getTombstone() throws Exception {
        SkipListMemtable table = new SkipListMemtable();
        table.put("alive", Entry.put("v".getBytes(), 1));
        table.delete("dead", 2);
        SSTableReader reader = writeAndRead(table);
        Entry e = reader.get("dead");
        assertThat(e).isNotNull();
        assertThat(e.isTombstone()).isTrue();
    }

    @Test
    void getKeyRequiringScan() throws Exception {
        // Key at position 65 requires scanning past sparse index entry at 64
        SkipListMemtable table = memtableWith(200);
        SSTableReader reader = writeAndRead(table);
        Entry e = reader.get("key0065");
        assertThat(e).isNotNull();
        assertThat(new String(e.value())).isEqualTo("val65");
    }

    @Test
    void getKeyOutOfRange() throws Exception {
        SkipListMemtable table = new SkipListMemtable();
        table.put("b", Entry.put("v".getBytes(), 1));
        table.put("d", Entry.put("v".getBytes(), 2));
        SSTableReader reader = writeAndRead(table);
        assertThat(reader.get("a")).isNull();
        assertThat(reader.get("e")).isNull();
    }

    @Test
    void readLargeSSTable() throws Exception {
        SkipListMemtable table = memtableWith(10_000);
        SSTableReader reader = writeAndRead(table);
        // Spot check random keys
        for (int i = 0; i < 10_000; i += 500) {
            Entry e = reader.get("key" + String.format("%04d", i));
            assertThat(e).isNotNull();
        }
    }

    private SkipListMemtable memtableWith(int n) {
        SkipListMemtable table = new SkipListMemtable();
        for (int i = 0; i < n; i++) {
            table.put("key" + String.format("%04d", i), Entry.put(("val" + i).getBytes(), i));
        }
        return table;
    }
}
