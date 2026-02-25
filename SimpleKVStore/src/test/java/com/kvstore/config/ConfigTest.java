package com.kvstore.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class ConfigTest {

    @Test
    void builderDefaults() {
        Config cfg = Config.builder().build();
        assertThat(cfg.getDataDir().toString()).endsWith(".kvstore/data");
        assertThat(cfg.getServerPort()).isEqualTo(7000);
        assertThat(cfg.getMemtableSizeThreshold()).isEqualTo(4L * 1024 * 1024);
        assertThat(cfg.getMemtableCountThreshold()).isEqualTo(10_000);
        assertThat(cfg.getCompactionLevelThreshold()).isEqualTo(4);
        assertThat(cfg.getBloomFilterFpRate()).isEqualTo(0.01);
        assertThat(cfg.getCacheMode()).isEqualTo(SSTableCacheMode.ALL_IN_MEMORY);
        assertThat(cfg.getWalFlushBatchSize()).isEqualTo(100);
        assertThat(cfg.getMaxKeySize()).isEqualTo(1024);
        assertThat(cfg.getMaxValueSize()).isEqualTo(1_048_576);
        assertThat(cfg.getMaxLevels()).isEqualTo(7);
    }

    @Test
    void builderCustomValues() {
        Config cfg = Config.builder()
                .serverPort(8080)
                .memtableSizeThreshold(2 * 1024 * 1024)
                .bloomFilterFpRate(0.05)
                .cacheMode(SSTableCacheMode.BLOOM_ONLY)
                .build();
        assertThat(cfg.getServerPort()).isEqualTo(8080);
        assertThat(cfg.getMemtableSizeThreshold()).isEqualTo(2 * 1024 * 1024);
        assertThat(cfg.getBloomFilterFpRate()).isEqualTo(0.05);
        assertThat(cfg.getCacheMode()).isEqualTo(SSTableCacheMode.BLOOM_ONLY);
    }

    @Test
    void fromPropertiesFile(@TempDir Path tmp) throws Exception {
        Path props = tmp.resolve("kvstore.properties");
        Files.writeString(props, "server.port=8080\nmemtable.size.threshold=2097152\n");
        Config cfg = Config.fromProperties(props);
        assertThat(cfg.getServerPort()).isEqualTo(8080);
        assertThat(cfg.getMemtableSizeThreshold()).isEqualTo(2_097_152);
        assertThat(cfg.getMaxKeySize()).isEqualTo(1024); // default preserved
    }

    @Test
    void rejectsNegativeMemtableThreshold() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Config.builder().memtableSizeThreshold(-1).build());
    }

    @Test
    void rejectsZeroBloomFpRate() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Config.builder().bloomFilterFpRate(0).build());
    }

    @Test
    void rejectsBloomFpRateOne() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Config.builder().bloomFilterFpRate(1.0).build());
    }

    @Test
    void rejectsInvalidPort() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> Config.builder().serverPort(0).build());
    }

    @Test
    void dataDirExpandsHome() {
        Config cfg = Config.builder().build();
        assertThat(cfg.getDataDir().toString()).doesNotStartWith("~");
        assertThat(cfg.getDataDir().isAbsolute()).isTrue();
    }
}
