package com.kvstore.integration;

import com.kvstore.config.Config;
import com.kvstore.server.KvStoreServer;
import com.kvstore.storage.lsm.LSMTree;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.net.ServerSocket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.*;

class PersistenceIT {

    @TempDir Path tmp;
    HttpClient client = HttpClient.newHttpClient();

    @Test
    void dataSurvivesRestart() throws Exception {
        int port = findFreePort();
        Config config = Config.builder().dataDir(tmp).serverPort(port).build();

        // Start, write data, stop
        LSMTree engine1 = new LSMTree(config);
        KvStoreServer server1 = new KvStoreServer(engine1, config);
        server1.start(port);
        put(port, "persist-key", "persist-value");
        server1.stop();

        // Restart on new port, verify data
        int port2 = findFreePort();
        Config config2 = Config.builder().dataDir(tmp).serverPort(port2).build();
        LSMTree engine2 = new LSMTree(config2);
        KvStoreServer server2 = new KvStoreServer(engine2, config2);
        server2.start(port2);
        try {
            HttpResponse<String> resp = get(port2, "persist-key");
            assertThat(resp.statusCode()).isEqualTo(200);
            assertThat(resp.body()).isEqualTo("persist-value");
        } finally {
            server2.stop();
        }
    }

    private HttpResponse<String> get(int port, String key) throws Exception {
        return client.send(HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/key/" + key)).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private void put(int port, String key, String value) throws Exception {
        client.send(HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/key/" + key))
                .PUT(HttpRequest.BodyPublishers.ofString(value)).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    static int findFreePort() throws Exception {
        try (ServerSocket s = new ServerSocket(0)) { return s.getLocalPort(); }
    }
}
