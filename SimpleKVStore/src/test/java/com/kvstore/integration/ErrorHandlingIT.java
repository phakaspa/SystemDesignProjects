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

class ErrorHandlingIT {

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
    void missingKeyReturns404() throws Exception {
        HttpResponse<String> resp = get("nonexistent-key");
        assertThat(resp.statusCode()).isEqualTo(404);
        assertThat(resp.body()).contains("KEY_NOT_FOUND");
    }

    @Test
    void keyTooLargeReturns400() throws Exception {
        String bigKey = "x".repeat(2048);
        HttpResponse<String> resp = put(bigKey, "val");
        assertThat(resp.statusCode()).isEqualTo(400);
        assertThat(resp.body()).contains("KEY_TOO_LARGE");
    }

    @Test
    void valueTooLargeReturns400() throws Exception {
        // Value just over the 1MB limit but under Javalin's request size
        String bigVal = "x".repeat(1_048_577);
        HttpResponse<String> resp = put("k", bigVal);
        assertThat(resp.statusCode()).isEqualTo(400);
        assertThat(resp.body()).contains("VALUE_TOO_LARGE");
    }

    private HttpResponse<String> get(String key) throws Exception {
        return client.send(HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/key/" + key)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> put(String key, String value) throws Exception {
        return client.send(HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/key/" + key))
                .PUT(HttpRequest.BodyPublishers.ofString(value)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    static int findFreePort() throws Exception {
        try (ServerSocket s = new ServerSocket(0)) { return s.getLocalPort(); }
    }
}
