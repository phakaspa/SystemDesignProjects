package com.kvstore.server;

import com.kvstore.config.Config;
import com.kvstore.storage.KeyNotFoundException;
import com.kvstore.storage.KeyTooLargeException;
import com.kvstore.storage.StorageEngine;
import com.kvstore.storage.ValueTooLargeException;
import io.javalin.testtools.JavalinTest;
import org.junit.jupiter.api.Test;

import java.io.IOException;

import static org.assertj.core.api.Assertions.*;

class KvStoreServerTest {

    private final Config config = Config.builder().build();

    @Test
    void putReturns201() {
        KvStoreServer server = new KvStoreServer(new StubEngine(), config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.put("/key/hello", "world");
            assertThat(resp.code()).isEqualTo(201);
        });
    }

    @Test
    void getReturnsValue() {
        StubEngine engine = new StubEngine();
        engine.value = "world".getBytes();
        KvStoreServer server = new KvStoreServer(engine, config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.get("/key/hello");
            assertThat(resp.code()).isEqualTo(200);
            assertThat(resp.body().string()).isEqualTo("world");
        });
    }

    @Test
    void getReturns404WhenNotFound() {
        KvStoreServer server = new KvStoreServer(new StubEngine(), config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.get("/key/missing");
            assertThat(resp.code()).isEqualTo(404);
        });
    }

    @Test
    void deleteReturns200() {
        KvStoreServer server = new KvStoreServer(new StubEngine(), config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.delete("/key/hello");
            assertThat(resp.code()).isEqualTo(200);
        });
    }

    @Test
    void keyTooLargeReturns400() {
        StubEngine engine = new StubEngine();
        engine.throwOnPut = new KeyTooLargeException("too large");
        KvStoreServer server = new KvStoreServer(engine, config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.put("/key/big", "val");
            assertThat(resp.code()).isEqualTo(400);
        });
    }

    @Test
    void valueTooLargeReturns400() {
        StubEngine engine = new StubEngine();
        engine.throwOnPut = new ValueTooLargeException("too large");
        KvStoreServer server = new KvStoreServer(engine, config);
        JavalinTest.test(server.getApp(), (srv, client) -> {
            var resp = client.put("/key/k", "bigval");
            assertThat(resp.code()).isEqualTo(400);
        });
    }

    /** Minimal stub for testing HTTP layer in isolation */
    private static class StubEngine implements StorageEngine {
        byte[] value = null;
        RuntimeException throwOnPut = null;

        @Override public void put(String key, byte[] val) {
            if (throwOnPut != null) throw throwOnPut;
            this.value = val;
        }
        @Override public byte[] get(String key) {
            if (value == null) throw new KeyNotFoundException("Not found: " + key);
            return value;
        }
        @Override public void delete(String key) {}
        @Override public void shutdown() {}
        @Override public void close() throws IOException {}
    }
}
