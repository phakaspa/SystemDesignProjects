package com.kvstore.storage.wal;

import com.kvstore.storage.Entry;
import com.kvstore.storage.Entry.EntryType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.AbstractMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class WalWriter implements Wal {

    private static final Logger log = LoggerFactory.getLogger(WalWriter.class);

    private final Path path;
    private final FileChannel channel;
    private final int flushBatchSize;
    private int writesSinceFlush;

    public WalWriter(Path path, int flushBatchSize) throws IOException {
        this.path = path;
        this.flushBatchSize = flushBatchSize;
        Files.createDirectories(path.getParent());
        this.channel = FileChannel.open(path,
                StandardOpenOption.CREATE, StandardOpenOption.WRITE, StandardOpenOption.APPEND);
    }

    @Override
    public void append(String key, Entry entry) throws IOException {
        byte[] keyBytes = key.getBytes(StandardCharsets.UTF_8);
        byte[] valBytes = entry.value();
        int valLen = entry.isTombstone() ? 0 : valBytes.length;

        // key_size(4) + type(1) + val_size(4) + key + value + timestamp(8)
        ByteBuffer buf = ByteBuffer.allocate(4 + 1 + 4 + keyBytes.length + valLen + 8);
        buf.putInt(keyBytes.length);
        buf.put((byte) entry.type().ordinal());
        buf.putInt(valLen);
        buf.put(keyBytes);
        if (valLen > 0) buf.put(valBytes);
        buf.putLong(entry.timestamp());
        buf.flip();

        channel.write(buf);
        writesSinceFlush++;
        if (writesSinceFlush >= flushBatchSize) {
            channel.force(false);
            writesSinceFlush = 0;
        }
    }

    @Override
    public List<Map.Entry<String, Entry>> replay() throws IOException {
        return WalReader.replay(path);
    }

    @Override
    public void delete() throws IOException {
        close();
        Files.deleteIfExists(path);
    }

    @Override
    public void close() throws IOException {
        if (channel.isOpen()) {
            channel.force(false);
            channel.close();
        }
    }

    public Path getPath() { return path; }
}
