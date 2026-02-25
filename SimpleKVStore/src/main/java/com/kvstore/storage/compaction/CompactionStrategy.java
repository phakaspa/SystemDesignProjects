package com.kvstore.storage.compaction;

import com.kvstore.storage.sstable.SSTableReader;

import java.io.IOException;
import java.util.List;

public interface CompactionStrategy {
    boolean shouldCompact(List<SSTableReader> levelTables);
    CompactionResult compact(List<SSTableReader> tables, java.nio.file.Path dataDir,
                              int targetLevel, int nextId, double bloomFpRate) throws IOException;
}
