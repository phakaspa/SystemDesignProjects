package com.kvstore.storage.sstable;

import java.nio.file.Path;
import java.time.Instant;

public record SSTableMetadata(
        int id,
        int level,
        Path dataPath,
        Path indexPath,
        Path bloomPath,
        int entryCount,
        long fileSize,
        String minKey,
        String maxKey,
        Instant createdAt
) {}
