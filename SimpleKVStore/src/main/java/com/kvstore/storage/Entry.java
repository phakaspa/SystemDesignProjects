package com.kvstore.storage;

public record Entry(EntryType type, byte[] value, long timestamp) {

    public enum EntryType { PUT, DELETE }

    public boolean isTombstone() {
        return type == EntryType.DELETE;
    }

    public static Entry put(byte[] value, long timestamp) {
        return new Entry(EntryType.PUT, value, timestamp);
    }

    public static Entry delete(long timestamp) {
        return new Entry(EntryType.DELETE, new byte[0], timestamp);
    }
}
