package com.kvstore.storage.memtable;

import com.kvstore.storage.Entry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.*;

class SkipListMemtableTest {

    private SkipListMemtable table;

    @BeforeEach
    void setUp() {
        table = new SkipListMemtable();
    }

    @Test
    void putAndGet() {
        table.put("k1", Entry.put("v1".getBytes(), 1));
        Entry e = table.get("k1");
        assertThat(e.isTombstone()).isFalse();
        assertThat(new String(e.value())).isEqualTo("v1");
    }

    @Test
    void getNonExistentReturnsNull() {
        assertThat(table.get("missing")).isNull();
    }

    @Test
    void deleteCreatesTombstone() {
        table.put("k1", Entry.put("v1".getBytes(), 1));
        table.delete("k1", 2);
        Entry e = table.get("k1");
        assertThat(e.isTombstone()).isTrue();
    }

    @Test
    void overwriteExistingKey() {
        table.put("k1", Entry.put("v1".getBytes(), 1));
        table.put("k1", Entry.put("v2".getBytes(), 2));
        assertThat(new String(table.get("k1").value())).isEqualTo("v2");
        assertThat(table.entryCount()).isEqualTo(1);
    }

    @Test
    void iteratorReturnsSortedOrder() {
        table.put("c", Entry.put("3".getBytes(), 1));
        table.put("a", Entry.put("1".getBytes(), 2));
        table.put("b", Entry.put("2".getBytes(), 3));

        List<String> keys = new ArrayList<>();
        table.iterator().forEachRemaining(e -> keys.add(e.getKey()));
        assertThat(keys).containsExactly("a", "b", "c");
    }

    @Test
    void sizeEstimation() {
        byte[] val = new byte[100];
        table.put("key", Entry.put(val, 1));
        assertThat(table.estimatedSizeBytes()).isEqualTo(3 + 100); // "key" = 3 bytes
    }

    @Test
    void sizeUpdatesOnOverwrite() {
        table.put("k", Entry.put(new byte[100], 1));
        long before = table.estimatedSizeBytes();
        table.put("k", Entry.put(new byte[50], 2));
        assertThat(table.estimatedSizeBytes()).isEqualTo(before - 50);
    }

    @Test
    void entryCount() {
        table.put("a", Entry.put("1".getBytes(), 1));
        table.put("b", Entry.put("2".getBytes(), 2));
        assertThat(table.entryCount()).isEqualTo(2);
    }

    @Test
    void concurrentPutAndGet() throws Exception {
        int threads = 8;
        int opsPerThread = 1000;
        ExecutorService exec = Executors.newFixedThreadPool(threads);
        List<Future<?>> futures = new ArrayList<>();

        for (int t = 0; t < threads; t++) {
            int threadId = t;
            futures.add(exec.submit(() -> {
                for (int i = 0; i < opsPerThread; i++) {
                    String key = "t" + threadId + "-k" + i;
                    table.put(key, Entry.put(("v" + i).getBytes(), i));
                    table.get(key);
                }
            }));
        }
        for (Future<?> f : futures) f.get(10, TimeUnit.SECONDS);
        exec.shutdown();

        assertThat(table.entryCount()).isEqualTo(threads * opsPerThread);
    }
}
