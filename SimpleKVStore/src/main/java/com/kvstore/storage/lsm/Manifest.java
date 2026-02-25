package com.kvstore.storage.lsm;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.kvstore.storage.sstable.SSTableMetadata;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.*;

public class Manifest {

    private static final Logger log = LoggerFactory.getLogger(Manifest.class);
    private static final ObjectMapper mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
            .enable(SerializationFeature.INDENT_OUTPUT);

    private final Path manifestPath;

    public Manifest(Path dataDir) {
        this.manifestPath = dataDir.resolve("meta/manifest.json");
    }

    public ManifestData read() throws IOException {
        if (!Files.exists(manifestPath)) return ManifestData.empty();
        try {
            return mapper.readValue(manifestPath.toFile(), ManifestData.class);
        } catch (Exception e) {
            log.error("Corrupt manifest, starting fresh: {}", e.getMessage());
            return ManifestData.empty();
        }
    }

    public void write(ManifestData data) throws IOException {
        Files.createDirectories(manifestPath.getParent());
        Path tmp = manifestPath.resolveSibling("manifest.json.tmp");
        mapper.writeValue(tmp.toFile(), data);
        Files.move(tmp, manifestPath, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ManifestData {
        public int version = 1;
        public int sequenceNumber = 1;
        public Map<String, List<SSTableEntry>> levels = new LinkedHashMap<>();
        public String lastCompactionTime;

        public static ManifestData empty() { return new ManifestData(); }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class SSTableEntry {
        public int id;
        public int level;
        public String dataFile;
        public String indexFile;
        public String bloomFile;
        public int entryCount;
        public long fileSize;
        public String minKey;
        public String maxKey;
        public String createdAt;

        public SSTableEntry() {}

        public static SSTableEntry from(SSTableMetadata m) {
            SSTableEntry e = new SSTableEntry();
            e.id = m.id();
            e.level = m.level();
            e.dataFile = m.dataPath().toString();
            e.indexFile = m.indexPath().toString();
            e.bloomFile = m.bloomPath().toString();
            e.entryCount = m.entryCount();
            e.fileSize = m.fileSize();
            e.minKey = m.minKey();
            e.maxKey = m.maxKey();
            e.createdAt = m.createdAt().toString();
            return e;
        }

        public SSTableMetadata toMetadata() {
            return new SSTableMetadata(id, level, Path.of(dataFile), Path.of(indexFile), Path.of(bloomFile),
                    entryCount, fileSize, minKey, maxKey, Instant.parse(createdAt));
        }
    }
}
