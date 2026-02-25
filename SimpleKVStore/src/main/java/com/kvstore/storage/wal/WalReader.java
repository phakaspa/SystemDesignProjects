package com.kvstore.storage.wal;

import com.kvstore.storage.Entry;
import com.kvstore.storage.Entry.EntryType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.AbstractMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class WalReader {

    private static final Logger log = LoggerFactory.getLogger(WalReader.class);

    private WalReader() {}

    public static List<Map.Entry<String, Entry>> replay(Path path) throws IOException {
        List<Map.Entry<String, Entry>> entries = new ArrayList<>();
        if (!path.toFile().exists() || path.toFile().length() == 0) return entries;

        try (FileChannel ch = FileChannel.open(path, StandardOpenOption.READ)) {
            ByteBuffer header = ByteBuffer.allocate(4 + 1 + 4); // key_size + type + val_size
            while (ch.position() < ch.size()) {
                try {
                    header.clear();
                    if (readFully(ch, header) < header.capacity()) {
                        log.warn("Truncated WAL entry header at offset {}", ch.position());
                        break;
                    }
                    header.flip();

                    int keySize = header.getInt();
                    byte typeByte = header.get();
                    int valSize = header.getInt();

                    ByteBuffer body = ByteBuffer.allocate(keySize + valSize + 8);
                    if (readFully(ch, body) < body.capacity()) {
                        log.warn("Truncated WAL entry body at offset {}", ch.position());
                        break;
                    }
                    body.flip();

                    byte[] keyBytes = new byte[keySize];
                    body.get(keyBytes);
                    byte[] valBytes = new byte[valSize];
                    if (valSize > 0) body.get(valBytes);
                    long timestamp = body.getLong();

                    EntryType type = typeByte == 0 ? EntryType.PUT : EntryType.DELETE;
                    Entry entry = new Entry(type, valBytes, timestamp);
                    entries.add(new AbstractMap.SimpleImmutableEntry<>(
                            new String(keyBytes, StandardCharsets.UTF_8), entry));
                } catch (Exception e) {
                    log.warn("Corrupt WAL entry, stopping replay: {}", e.getMessage());
                    break;
                }
            }
        }
        return entries;
    }

    private static int readFully(FileChannel ch, ByteBuffer buf) throws IOException {
        int total = 0;
        while (buf.hasRemaining()) {
            int n = ch.read(buf);
            if (n == -1) break;
            total += n;
        }
        return total;
    }
}
