package com.kvstore.integration;

import com.kvstore.config.Config;
import com.kvstore.server.KvStoreServer;
import com.kvstore.storage.lsm.LSMTree;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;

import java.net.ServerSocket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class BasicOperationsIT {

    @TempDir static Path tmp;
    static KvStoreServer server;
    static int port;
    static HttpClient client = HttpClient.newHttpClient();

    @BeforeAll
    static void startServer() throws Exception {
        port = findFreePort();
        Config config = Config.builder().dataDir(tmp).serverPort(port).build();
        LSMTree engine = new LSMTree(config);
        server = new KvStoreServer(engine, config);
        server.start(port);
    }

    @AfterAll
    static void stopServer() { server.stop(); }

    @Test
    void putAndGet() throws Exception {
        put("hello", "world");
        assertThat(get("hello").body()).isEqualTo("world");
    }

    @Test
    void putDeleteGet404() throws Exception {
        put("temp", "value");
        delete("temp");
        assertThat(get("temp").statusCode()).isEqualTo(404);
    }

    @Test
    void updateExistingKey() throws Exception {
        put("update-key", "v1");
        put("update-key", "v2");
        assertThat(get("update-key").body()).isEqualTo("v2");
    }

    @Test
    void largeValueNearLimit() throws Exception {
        String bigVal = "x".repeat(500_000);
        put("big", bigVal);
        assertThat(get("big").body()).isEqualTo(bigVal);
    }

    private HttpResponse<String> get(String key) throws Exception {
        return client.send(HttpRequest.newBuilder().uri(URI.create(url(key))).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private void put(String key, String value) throws Exception {
        client.send(HttpRequest.newBuilder().uri(URI.create(url(key)))
                .PUT(HttpRequest.BodyPublishers.ofString(value)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private void delete(String key) throws Exception {
        client.send(HttpRequest.newBuilder().uri(URI.create(url(key))).DELETE().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private String url(String key) { return "http://localhost:" + port + "/key/" + key; }

    static int findFreePort() throws Exception {
        try (ServerSocket s = new ServerSocket(0)) { return s.getLocalPort(); }
    }
}
