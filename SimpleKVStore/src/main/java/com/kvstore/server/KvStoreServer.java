package com.kvstore.server;

import com.kvstore.config.Config;
import com.kvstore.storage.KeyNotFoundException;
import com.kvstore.storage.KeyTooLargeException;
import com.kvstore.storage.StorageEngine;
import com.kvstore.storage.ValueTooLargeException;
import io.javalin.Javalin;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class KvStoreServer {

    private static final Logger log = LoggerFactory.getLogger(KvStoreServer.class);

    private final Javalin app;
    private final StorageEngine engine;

    public KvStoreServer(StorageEngine engine, Config config) {
        this.engine = engine;
        this.app = Javalin.create(cfg -> {
            cfg.http.maxRequestSize = config.getMaxValueSize() + 4096L;
            cfg.useVirtualThreads = true;
            cfg.showJavalinBanner = false;
        });

        app.get("/key/{id}", this::handleGet);
        app.put("/key/{id}", this::handlePut);
        app.delete("/key/{id}", this::handleDelete);

        app.exception(KeyNotFoundException.class, (e, ctx) -> errorResponse(ctx, 404, "KEY_NOT_FOUND", e.getMessage()));
        app.exception(KeyTooLargeException.class, (e, ctx) -> errorResponse(ctx, 400, "KEY_TOO_LARGE", e.getMessage()));
        app.exception(ValueTooLargeException.class, (e, ctx) -> errorResponse(ctx, 400, "VALUE_TOO_LARGE", e.getMessage()));
        app.exception(Exception.class, (e, ctx) -> {
            log.error("Internal error", e);
            errorResponse(ctx, 500, "INTERNAL_ERROR", "Internal server error");
        });

        app.events(event -> event.serverStopping(() -> {
            log.info("Server stopping, shutting down storage engine");
            engine.shutdown();
        }));
    }

    public void start(int port) {
        app.start(port);
        log.info("KV Store server started on port {}", port);
    }

    public void stop() {
        app.stop();
    }

    public Javalin getApp() { return app; }

    private void handleGet(Context ctx) {
        String key = ctx.pathParam("id");
        byte[] value = engine.get(key);
        if (value == null) {
            throw new KeyNotFoundException("Key not found: " + key);
        }
        ctx.result(value);
    }

    private void handlePut(Context ctx) {
        String key = ctx.pathParam("id");
        byte[] value = ctx.bodyAsBytes();
        engine.put(key, value);
        ctx.status(201);
    }

    private void handleDelete(Context ctx) {
        String key = ctx.pathParam("id");
        engine.delete(key);
        ctx.status(200);
    }

    private void errorResponse(Context ctx, int status, String error, String message) {
        ctx.status(status).json(new ErrorBody(error, message));
    }

    private record ErrorBody(String error, String message) {}
}
