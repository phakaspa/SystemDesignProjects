package com.kvstore.storage.memtable;

import com.kvstore.storage.Entry;

import java.util.Iterator;
import java.util.Map;

public interface Memtable {
    void put(String key, Entry entry);
    Entry get(String key);
    void delete(String key, long timestamp);
    Iterator<Map.Entry<String, Entry>> iterator();
    long estimatedSizeBytes();
    int entryCount();
}
