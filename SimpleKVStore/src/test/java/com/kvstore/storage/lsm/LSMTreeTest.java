package com.kvstore.storage.lsm;

import com.kvstore.config.Config;
import com.kvstore.storage.KeyTooLargeException;
import com.kvstore.storage.ValueTooLargeException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class LSMTreeTest {

    @TempDir Path tmp;
    private LSMTree tree;

    @BeforeEach
    void setUp() throws Exception {
        tree = new LSMTree(Config.builder()
                .dataDir(tmp)
                .memtableSizeThreshold(1024) // 1KB for easy flush
                .memtableCountThreshold(10)
                .build());
    }

    @AfterEach
    void tearDown() { tree.shutdown(); }

    @Test
    void putAndGet() {
        tree.put("hello", "world".getBytes());
        assertThat(new String(tree.get("hello"))).isEqualTo("world");
    }

    @Test
    void getNonExistentReturnsNull() {
        assertThat(tree.get("missing")).isNull();
    }

    @Test
    void deleteReturnsNull() {
        tree.put("k1", "v1".getBytes());
        tree.delete("k1");
        assertThat(tree.get("k1")).isNull();
    }

    @Test
    void updateOverwrites() {
        tree.put("k1", "v1".getBytes());
        tree.put("k1", "v2".getBytes());
        assertThat(new String(tree.get("k1"))).isEqualTo("v2");
    }

    @Test
    void flushTriggersAtCountThreshold() throws Exception {
        for (int i = 0; i < 10; i++) {
            tree.put("key" + i, ("val" + i).getBytes());
        }
        Thread.sleep(500); // wait for async flush
        // Data should still be readable after flush
        for (int i = 0; i < 10; i++) {
            assertThat(tree.get("key" + i)).isNotNull();
        }
    }

    @Test
    void dataReadableAfterFlush() throws Exception {
        for (int i = 0; i < 15; i++) {
            tree.put("key" + String.format("%03d", i), ("val" + i).getBytes());
        }
        Thread.sleep(500);
        for (int i = 0; i < 15; i++) {
            byte[] val = tree.get("key" + String.format("%03d", i));
            assertThat(val).isNotNull();
            assertThat(new String(val)).isEqualTo("val" + i);
        }
    }

    @Test
    void newestVersionWinsAcrossFlush() throws Exception {
        tree.put("k1", "v1".getBytes());
        // Trigger flush
        for (int i = 0; i < 10; i++) {
            tree.put("pad" + i, new byte[200]);
        }
        Thread.sleep(500);
        // Overwrite in new memtable
        tree.put("k1", "v2".getBytes());
        assertThat(new String(tree.get("k1"))).isEqualTo("v2");
    }

    @Test
    void tombstoneHidesOldValueAfterFlush() throws Exception {
        tree.put("k1", "v1".getBytes());
        // Trigger flush
        for (int i = 0; i < 10; i++) {
            tree.put("pad" + i, new byte[200]);
        }
        Thread.sleep(500);
        tree.delete("k1");
        assertThat(tree.get("k1")).isNull();
    }

    @Test
    void multipleFlushes() throws Exception {
        for (int batch = 0; batch < 3; batch++) {
            for (int i = 0; i < 10; i++) {
                tree.put("b" + batch + "k" + i, ("v" + batch + i).getBytes());
            }
            Thread.sleep(300);
        }
        Thread.sleep(500);
        // All data from all batches should be readable
        for (int batch = 0; batch < 3; batch++) {
            for (int i = 0; i < 10; i++) {
                assertThat(tree.get("b" + batch + "k" + i)).isNotNull();
            }
        }
    }

    @Test
    void recoveryAfterShutdown() throws Exception {
        for (int i = 0; i < 15; i++) {
            tree.put("key" + String.format("%03d", i), ("val" + i).getBytes());
        }
        tree.shutdown();

        // Reopen from same data dir
        LSMTree tree2 = new LSMTree(Config.builder()
                .dataDir(tmp)
                .memtableSizeThreshold(1024)
                .memtableCountThreshold(10)
                .build());
        try {
            for (int i = 0; i < 15; i++) {
                byte[] val = tree2.get("key" + String.format("%03d", i));
                assertThat(val).isNotNull();
                assertThat(new String(val)).isEqualTo("val" + i);
            }
        } finally {
            tree2.shutdown();
        }
    }

    @Test
    void manifestWrittenAfterFlush() throws Exception {
        for (int i = 0; i < 10; i++) {
            tree.put("key" + i, ("val" + i).getBytes());
        }
        Thread.sleep(500);
        assertThat(tmp.resolve("meta/manifest.json").toFile()).exists();
    }

    @Test
    void rejectsKeyTooLarge() {
        String bigKey = "x".repeat(2048);
        assertThatThrownBy(() -> tree.put(bigKey, "v".getBytes()))
                .isInstanceOf(KeyTooLargeException.class);
    }

    @Test
    void rejectsValueTooLarge() {
        byte[] bigVal = new byte[2_000_000];
        assertThatThrownBy(() -> tree.put("k", bigVal))
                .isInstanceOf(ValueTooLargeException.class);
    }
}
