package com.kvstore.storage.sstable;

import com.google.common.hash.BloomFilter;
import com.google.common.hash.Funnels;
import com.kvstore.storage.Entry;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;

public class SSTableWriter {

    private static final int SPARSE_INDEX_INTERVAL = 64;

    public SSTableMetadata write(Iterator<Map.Entry<String, Entry>> entries, Path dataDir,
                                  int level, int id, int expectedEntries, double bloomFpRate) throws IOException {
        Path levelDir = dataDir.resolve("sstables/L" + level);
        Files.createDirectories(levelDir);

        String prefix = String.format("%06d", id);
        Path dataPath = levelDir.resolve(prefix + ".data");
        Path indexPath = levelDir.resolve(prefix + ".index");
        Path bloomPath = levelDir.resolve(prefix + ".bloom");

        @SuppressWarnings("UnstableApiUsage")
        BloomFilter<CharSequence> bloom = BloomFilter.create(
                Funnels.stringFunnel(StandardCharsets.UTF_8),
                Math.max(expectedEntries, 1), bloomFpRate);

        List<IndexEntry> sparseIndex = new ArrayList<>();
        String minKey = null, maxKey = null;
        int count = 0;
        long offset = 4; // skip entry_count header

        // Write data file
        try (BufferedOutputStream out = new BufferedOutputStream(new FileOutputStream(dataPath.toFile()))) {
            // placeholder for entry count — write 0, patch later
            writeInt(out, 0);

            while (entries.hasNext()) {
                Map.Entry<String, Entry> kv = entries.next();
                String key = kv.getKey();
                Entry entry = kv.getValue();

                if (minKey == null) minKey = key;
                maxKey = key;

                bloom.put(key);

                if (count % SPARSE_INDEX_INTERVAL == 0) {
                    sparseIndex.add(new IndexEntry(key, offset));
                }

                byte[] keyBytes = key.getBytes(StandardCharsets.UTF_8);
                int valLen = entry.isTombstone() ? 0 : entry.value().length;

                // key_len(4) + val_len(4) + type(1) + key + value + timestamp(8)
                int entrySize = 4 + 4 + 1 + keyBytes.length + valLen + 8;

                writeInt(out, keyBytes.length);
                writeInt(out, valLen);
                out.write((byte) entry.type().ordinal());
                out.write(keyBytes);
                if (valLen > 0) out.write(entry.value());
                writeLong(out, entry.timestamp());

                offset += entrySize;
                count++;
            }
        }

        // Patch entry count at start of data file
        try (RandomAccessFile raf = new RandomAccessFile(dataPath.toFile(), "rw")) {
            raf.writeInt(count);
        }

        // Write index file
        try (BufferedOutputStream out = new BufferedOutputStream(new FileOutputStream(indexPath.toFile()))) {
            writeInt(out, count);
            writeInt(out, sparseIndex.size());
            for (IndexEntry ie : sparseIndex) {
                byte[] keyBytes = ie.key.getBytes(StandardCharsets.UTF_8);
                writeInt(out, keyBytes.length);
                out.write(keyBytes);
                writeLong(out, ie.offset);
            }
        }

        // Write bloom file
        try (OutputStream out = new BufferedOutputStream(new FileOutputStream(bloomPath.toFile()))) {
            bloom.writeTo(out);
        }

        long fileSize = Files.size(dataPath);
        return new SSTableMetadata(id, level, dataPath, indexPath, bloomPath,
                count, fileSize, minKey, maxKey, Instant.now());
    }

    private static void writeInt(OutputStream out, int v) throws IOException {
        out.write((v >>> 24) & 0xFF);
        out.write((v >>> 16) & 0xFF);
        out.write((v >>> 8) & 0xFF);
        out.write(v & 0xFF);
    }

    private static void writeLong(OutputStream out, long v) throws IOException {
        for (int i = 56; i >= 0; i -= 8) {
            out.write((int) (v >>> i) & 0xFF);
        }
    }

    private record IndexEntry(String key, long offset) {}
}
