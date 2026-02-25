package com.kvstore.storage;

import java.io.Closeable;

public interface StorageEngine extends Closeable {
    void put(String key, byte[] value);
    byte[] get(String key);
    void delete(String key);
    void shutdown();
}
