package com.kvstore.storage.compaction;

import com.kvstore.storage.sstable.SSTableMetadata;
import com.kvstore.storage.sstable.SSTableReader;

import java.util.List;

public record CompactionResult(
        SSTableReader mergedReader,
        SSTableMetadata mergedMetadata,
        List<SSTableReader> compactedTables
) {}
