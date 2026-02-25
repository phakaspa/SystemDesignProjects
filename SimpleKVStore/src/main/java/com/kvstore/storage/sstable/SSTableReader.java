package com.kvstore.storage.sstable;

import com.google.common.hash.BloomFilter;
import com.google.common.hash.Funnels;
import com.kvstore.storage.Entry;
import com.kvstore.storage.Entry.EntryType;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class SSTableReader {

    private final SSTableMetadata metadata;
    @SuppressWarnings("UnstableApiUsage")
    private BloomFilter<CharSequence> bloom;
    private List<SparseIndexEntry> sparseIndex;

    public SSTableReader(SSTableMetadata metadata) throws IOException {
        this.metadata = metadata;
        loadBloomFilter();
        loadSparseIndex();
    }

    public SSTableMetadata getMetadata() { return metadata; }

    @SuppressWarnings("UnstableApiUsage")
    public boolean mightContain(String key) {
        return bloom.mightContain(key);
    }

    public Entry get(String key) throws IOException {
        if (!mightContain(key)) return null;

        // Key range check
        if (key.compareTo(metadata.minKey()) < 0 || key.compareTo(metadata.maxKey()) > 0) return null;

        // Binary search sparse index for nearest offset <= key
        long offset = findStartOffset(key);

        try (RandomAccessFile raf = new RandomAccessFile(metadata.dataPath().toFile(), "r")) {
            raf.seek(offset);
            while (raf.getFilePointer() < raf.length()) {
                int keyLen = raf.readInt();
                int valLen = raf.readInt();
                byte typeByte = raf.readByte();
                byte[] keyBytes = new byte[keyLen];
                raf.readFully(keyBytes);
                byte[] valBytes = new byte[valLen];
                if (valLen > 0) raf.readFully(valBytes);
                long timestamp = raf.readLong();

                String readKey = new String(keyBytes, StandardCharsets.UTF_8);
                int cmp = readKey.compareTo(key);
                if (cmp == 0) {
                    EntryType type = typeByte == 0 ? EntryType.PUT : EntryType.DELETE;
                    return new Entry(type, valBytes, timestamp);
                }
                if (cmp > 0) return null; // past target in sorted order
            }
        }
        return null;
    }

    /** Iterator over all entries in sorted order — used by compaction. */
    public Iterator<Map.Entry<String, Entry>> iterator() throws IOException {
        List<Map.Entry<String, Entry>> entries = new ArrayList<>();
        try (RandomAccessFile raf = new RandomAccessFile(metadata.dataPath().toFile(), "r")) {
            int count = raf.readInt();
            for (int i = 0; i < count; i++) {
                int keyLen = raf.readInt();
                int valLen = raf.readInt();
                byte typeByte = raf.readByte();
                byte[] keyBytes = new byte[keyLen];
                raf.readFully(keyBytes);
                byte[] valBytes = new byte[valLen];
                if (valLen > 0) raf.readFully(valBytes);
                long timestamp = raf.readLong();

                EntryType type = typeByte == 0 ? EntryType.PUT : EntryType.DELETE;
                entries.add(new AbstractMap.SimpleImmutableEntry<>(
                        new String(keyBytes, StandardCharsets.UTF_8),
                        new Entry(type, valBytes, timestamp)));
            }
        }
        return entries.iterator();
    }

    @SuppressWarnings("UnstableApiUsage")
    private void loadBloomFilter() throws IOException {
        try (InputStream in = new BufferedInputStream(new FileInputStream(metadata.bloomPath().toFile()))) {
            bloom = BloomFilter.readFrom(in, Funnels.stringFunnel(StandardCharsets.UTF_8));
        }
    }

    private void loadSparseIndex() throws IOException {
        sparseIndex = new ArrayList<>();
        try (DataInputStream in = new DataInputStream(
                new BufferedInputStream(new FileInputStream(metadata.indexPath().toFile())))) {
            in.readInt(); // total entries
            int indexCount = in.readInt();
            for (int i = 0; i < indexCount; i++) {
                int keyLen = in.readInt();
                byte[] keyBytes = new byte[keyLen];
                in.readFully(keyBytes);
                long offset = in.readLong();
                sparseIndex.add(new SparseIndexEntry(new String(keyBytes, StandardCharsets.UTF_8), offset));
            }
        }
    }

    private long findStartOffset(String key) {
        long offset = 4; // skip entry_count header
        for (int i = sparseIndex.size() - 1; i >= 0; i--) {
            if (sparseIndex.get(i).key.compareTo(key) <= 0) {
                offset = sparseIndex.get(i).offset;
                break;
            }
        }
        return offset;
    }

    private record SparseIndexEntry(String key, long offset) {}
}
