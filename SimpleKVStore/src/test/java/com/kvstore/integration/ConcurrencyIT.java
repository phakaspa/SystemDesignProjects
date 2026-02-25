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
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.*;

class ConcurrencyIT {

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
    void concurrentPutAndGet() throws Exception {
        int threads = 10;
        int opsPerThread = 50;
        ExecutorService exec = Executors.newFixedThreadPool(threads);
        List<Future<?>> futures = new ArrayList<>();

        for (int t = 0; t < threads; t++) {
            int threadId = t;
            futures.add(exec.submit(() -> {
                for (int i = 0; i < opsPerThread; i++) {
                    String key = "t" + threadId + "-k" + i;
                    put(key, "v" + i);
                    HttpResponse<String> resp = get(key);
                    assertThat(resp.statusCode()).isEqualTo(200);
                }
                return null;
            }));
        }

        for (Future<?> f : futures) f.get(30, TimeUnit.SECONDS);
        exec.shutdown();
    }

    private static void put(String key, String value) {
        try {
            client.send(HttpRequest.newBuilder()
                    .uri(URI.create("http://localhost:" + port + "/key/" + key))
                    .PUT(HttpRequest.BodyPublishers.ofString(value)).build(),
                    HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    private static HttpResponse<String> get(String key) {
        try {
            return client.send(HttpRequest.newBuilder()
                    .uri(URI.create("http://localhost:" + port + "/key/" + key)).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    static int findFreePort() throws Exception {
        try (ServerSocket s = new ServerSocket(0)) { return s.getLocalPort(); }
    }
}
