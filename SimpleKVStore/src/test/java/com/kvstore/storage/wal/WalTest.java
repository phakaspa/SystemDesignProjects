package com.kvstore.storage.wal;

import com.kvstore.storage.Entry;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.RandomAccessFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;

class WalTest {

    @TempDir Path tmp;

    private Path walPath() { return tmp.resolve("wal/000001.wal"); }

    @Test
    void appendCreatesFile() throws Exception {
        try (WalWriter w = new WalWriter(walPath(), 100)) {
            w.append("k1", Entry.put("v1".getBytes(), 1));
        }
        assertThat(walPath().toFile()).exists().satisfies(f -> assertThat(f.length()).isGreaterThan(0));
    }

    @Test
    void roundTrip() throws Exception {
        try (WalWriter w = new WalWriter(walPath(), 100)) {
            for (int i = 0; i < 100; i++) {
                w.append("key" + i, Entry.put(("val" + i).getBytes(), i));
            }
        }
        List<Map.Entry<String, Entry>> entries = WalReader.replay(walPath());
        assertThat(entries).hasSize(100);
        for (int i = 0; i < 100; i++) {
            assertThat(entries.get(i).getKey()).isEqualTo("key" + i);
            assertThat(new String(entries.get(i).getValue().value())).isEqualTo("val" + i);
            assertThat(entries.get(i).getValue().timestamp()).isEqualTo(i);
        }
    }

    @Test
    void mixedPutAndDelete() throws Exception {
        try (WalWriter w = new WalWriter(walPath(), 100)) {
            w.append("k1", Entry.put("v1".getBytes(), 1));
            w.append("k2", Entry.delete(2));
            w.append("k3", Entry.put("v3".getBytes(), 3));
        }
        List<Map.Entry<String, Entry>> entries = WalReader.replay(walPath());
        assertThat(entries).hasSize(3);
        assertThat(entries.get(0).getValue().isTombstone()).isFalse();
        assertThat(entries.get(1).getValue().isTombstone()).isTrue();
        assertThat(entries.get(2).getValue().isTombstone()).isFalse();
    }

    @Test
    void emptyWalReturnsEmptyList() throws Exception {
        try (WalWriter w = new WalWriter(walPath(), 100)) {
            // write nothing
        }
        assertThat(WalReader.replay(walPath())).isEmpty();
    }

    @Test
    void truncatedWalRecovery() throws Exception {
        try (WalWriter w = new WalWriter(walPath(), 100)) {
            for (int i = 0; i < 10; i++) {
                w.append("key" + i, Entry.put(("val" + i).getBytes(), i));
            }
        }
        // Truncate last few bytes to simulate crash
        try (RandomAccessFile raf = new RandomAccessFile(walPath().toFile(), "rw")) {
            raf.setLength(raf.length() - 5);
        }
        List<Map.Entry<String, Entry>> entries = WalReader.replay(walPath());
        assertThat(entries).hasSize(9); // last entry truncated
    }

    @Test
    void deleteRemovesFile() throws Exception {
        WalWriter w = new WalWriter(walPath(), 100);
        w.append("k1", Entry.put("v1".getBytes(), 1));
        w.delete();
        assertThat(walPath().toFile()).doesNotExist();
    }
}
