package com.kvstore.config;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

public final class Config {

    private final Path dataDir;
    private final int serverPort;
    private final long memtableSizeThreshold;
    private final int memtableCountThreshold;
    private final int compactionLevelThreshold;
    private final double bloomFilterFpRate;
    private final SSTableCacheMode cacheMode;
    private final int walFlushBatchSize;
    private final int maxKeySize;
    private final int maxValueSize;
    private final int maxLevels;

    private Config(Builder b) {
        this.dataDir = b.dataDir;
        this.serverPort = b.serverPort;
        this.memtableSizeThreshold = b.memtableSizeThreshold;
        this.memtableCountThreshold = b.memtableCountThreshold;
        this.compactionLevelThreshold = b.compactionLevelThreshold;
        this.bloomFilterFpRate = b.bloomFilterFpRate;
        this.cacheMode = b.cacheMode;
        this.walFlushBatchSize = b.walFlushBatchSize;
        this.maxKeySize = b.maxKeySize;
        this.maxValueSize = b.maxValueSize;
        this.maxLevels = b.maxLevels;
    }

    public static Builder builder() { return new Builder(); }

    public static Config fromProperties(Path path) throws IOException {
        Properties props = new Properties();
        try (InputStream in = Files.newInputStream(path)) {
            props.load(in);
        }
        Builder b = builder();
        if (props.containsKey("data.dir"))
            b.dataDir(Path.of(props.getProperty("data.dir")));
        if (props.containsKey("server.port"))
            b.serverPort(Integer.parseInt(props.getProperty("server.port")));
        if (props.containsKey("memtable.size.threshold"))
            b.memtableSizeThreshold(Long.parseLong(props.getProperty("memtable.size.threshold")));
        if (props.containsKey("memtable.count.threshold"))
            b.memtableCountThreshold(Integer.parseInt(props.getProperty("memtable.count.threshold")));
        if (props.containsKey("compaction.level.threshold"))
            b.compactionLevelThreshold(Integer.parseInt(props.getProperty("compaction.level.threshold")));
        if (props.containsKey("bloom.filter.fp.rate"))
            b.bloomFilterFpRate(Double.parseDouble(props.getProperty("bloom.filter.fp.rate")));
        if (props.containsKey("cache.mode"))
            b.cacheMode(SSTableCacheMode.valueOf(props.getProperty("cache.mode")));
        if (props.containsKey("wal.flush.batch.size"))
            b.walFlushBatchSize(Integer.parseInt(props.getProperty("wal.flush.batch.size")));
        if (props.containsKey("max.key.size"))
            b.maxKeySize(Integer.parseInt(props.getProperty("max.key.size")));
        if (props.containsKey("max.value.size"))
            b.maxValueSize(Integer.parseInt(props.getProperty("max.value.size")));
        if (props.containsKey("max.levels"))
            b.maxLevels(Integer.parseInt(props.getProperty("max.levels")));
        return b.build();
    }

    public Path getDataDir() { return dataDir; }
    public int getServerPort() { return serverPort; }
    public long getMemtableSizeThreshold() { return memtableSizeThreshold; }
    public int getMemtableCountThreshold() { return memtableCountThreshold; }
    public int getCompactionLevelThreshold() { return compactionLevelThreshold; }
    public double getBloomFilterFpRate() { return bloomFilterFpRate; }
    public SSTableCacheMode getCacheMode() { return cacheMode; }
    public int getWalFlushBatchSize() { return walFlushBatchSize; }
    public int getMaxKeySize() { return maxKeySize; }
    public int getMaxValueSize() { return maxValueSize; }
    public int getMaxLevels() { return maxLevels; }

    public static final class Builder {
        private Path dataDir = Path.of(System.getProperty("user.home"), ".kvstore", "data");
        private int serverPort = 7000;
        private long memtableSizeThreshold = 4L * 1024 * 1024;
        private int memtableCountThreshold = 10_000;
        private int compactionLevelThreshold = 4;
        private double bloomFilterFpRate = 0.01;
        private SSTableCacheMode cacheMode = SSTableCacheMode.ALL_IN_MEMORY;
        private int walFlushBatchSize = 100;
        private int maxKeySize = 1024;
        private int maxValueSize = 1_048_576;
        private int maxLevels = 7;

        private Builder() {}

        public Builder dataDir(Path v) { this.dataDir = v; return this; }
        public Builder serverPort(int v) { this.serverPort = v; return this; }
        public Builder memtableSizeThreshold(long v) { this.memtableSizeThreshold = v; return this; }
        public Builder memtableCountThreshold(int v) { this.memtableCountThreshold = v; return this; }
        public Builder compactionLevelThreshold(int v) { this.compactionLevelThreshold = v; return this; }
        public Builder bloomFilterFpRate(double v) { this.bloomFilterFpRate = v; return this; }
        public Builder cacheMode(SSTableCacheMode v) { this.cacheMode = v; return this; }
        public Builder walFlushBatchSize(int v) { this.walFlushBatchSize = v; return this; }
        public Builder maxKeySize(int v) { this.maxKeySize = v; return this; }
        public Builder maxValueSize(int v) { this.maxValueSize = v; return this; }
        public Builder maxLevels(int v) { this.maxLevels = v; return this; }

        public Config build() {
            validate();
            return new Config(this);
        }

        private void validate() {
            if (dataDir == null) throw new IllegalArgumentException("dataDir must not be null");
            if (serverPort <= 0 || serverPort > 65535) throw new IllegalArgumentException("serverPort must be 1-65535");
            if (memtableSizeThreshold <= 0) throw new IllegalArgumentException("memtableSizeThreshold must be positive");
            if (memtableCountThreshold <= 0) throw new IllegalArgumentException("memtableCountThreshold must be positive");
            if (compactionLevelThreshold <= 0) throw new IllegalArgumentException("compactionLevelThreshold must be positive");
            if (bloomFilterFpRate <= 0.0 || bloomFilterFpRate >= 1.0) throw new IllegalArgumentException("bloomFilterFpRate must be in (0, 1)");
            if (cacheMode == null) throw new IllegalArgumentException("cacheMode must not be null");
            if (walFlushBatchSize <= 0) throw new IllegalArgumentException("walFlushBatchSize must be positive");
            if (maxKeySize <= 0) throw new IllegalArgumentException("maxKeySize must be positive");
            if (maxValueSize <= 0) throw new IllegalArgumentException("maxValueSize must be positive");
            if (maxLevels <= 0) throw new IllegalArgumentException("maxLevels must be positive");
        }
    }
}
