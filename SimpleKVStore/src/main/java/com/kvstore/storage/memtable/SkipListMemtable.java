package com.kvstore.storage.memtable;

import com.kvstore.storage.Entry;

import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicInteger;

public class SkipListMemtable implements Memtable {

    private final ConcurrentSkipListMap<String, Entry> map = new ConcurrentSkipListMap<>();
    private final AtomicLong sizeBytes = new AtomicLong();
    private final AtomicInteger count = new AtomicInteger();

    @Override
    public void put(String key, Entry entry) {
        Entry prev = map.put(key, entry);
        if (prev == null) {
            count.incrementAndGet();
            sizeBytes.addAndGet(key.length() + entry.value().length);
        } else {
            sizeBytes.addAndGet(entry.value().length - prev.value().length);
        }
    }

    @Override
    public Entry get(String key) {
        return map.get(key);
    }

    @Override
    public void delete(String key, long timestamp) {
        put(key, Entry.delete(timestamp));
    }

    @Override
    public Iterator<Map.Entry<String, Entry>> iterator() {
        return map.entrySet().iterator();
    }

    @Override
    public long estimatedSizeBytes() {
        return sizeBytes.get();
    }

    @Override
    public int entryCount() {
        return count.get();
    }
}
