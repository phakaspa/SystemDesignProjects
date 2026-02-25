package com.kvstore.storage.wal;

import com.kvstore.storage.Entry;

import java.io.Closeable;
import java.io.IOException;
import java.util.List;
import java.util.Map;

public interface Wal extends Closeable {
    void append(String key, Entry entry) throws IOException;
    List<Map.Entry<String, Entry>> replay() throws IOException;
    void delete() throws IOException;
}
