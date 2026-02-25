package com.kvstore.cli;

import java.io.BufferedReader;
import java.io.Console;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class CliRepl {

    private final String baseUrl;
    private final HttpClient client = HttpClient.newHttpClient();

    public CliRepl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public void run() {
        Console console = System.console();
        if (console != null) {
            runWithConsole(console);
        } else {
            runWithReader();
        }
    }

    private void runWithConsole(Console console) {
        console.printf("KV Store CLI. Commands: get <key>, put <key> <value>, delete <key>, exit%n");
        String line;
        while ((line = console.readLine("kvstore> ")) != null) {
            line = line.trim();
            if (line.isEmpty()) continue;
            if ("exit".equalsIgnoreCase(line)) break;
            try { processCommand(line); } catch (Exception e) { console.printf("Error: %s%n", e.getMessage()); }
        }
    }

    private void runWithReader() {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(System.in))) {
            System.out.println("KV Store CLI. Commands: get <key>, put <key> <value>, delete <key>, exit");
            System.out.print("kvstore> ");
            System.out.flush();
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) { System.out.print("kvstore> "); System.out.flush(); continue; }
                if ("exit".equalsIgnoreCase(line)) break;
                try { processCommand(line); } catch (Exception e) { System.out.println("Error: " + e.getMessage()); }
                System.out.print("kvstore> ");
                System.out.flush();
            }
        } catch (Exception e) {
            System.err.println("CLI error: " + e.getMessage());
        }
    }

    private void processCommand(String line) throws Exception {
        String[] parts = line.split("\\s+", 3);
        String cmd = parts[0].toLowerCase();

        switch (cmd) {
            case "get" -> {
                if (parts.length < 2) { System.out.println("Usage: get <key>"); return; }
                HttpResponse<String> resp = client.send(
                        HttpRequest.newBuilder().uri(URI.create(baseUrl + "/key/" + parts[1])).GET().build(),
                        HttpResponse.BodyHandlers.ofString());
                System.out.println(resp.statusCode() + (resp.statusCode() == 200 ? " OK: " + resp.body() : " " + resp.body()));
            }
            case "put" -> {
                if (parts.length < 3) { System.out.println("Usage: put <key> <value>"); return; }
                HttpResponse<String> resp = client.send(
                        HttpRequest.newBuilder().uri(URI.create(baseUrl + "/key/" + parts[1]))
                                .PUT(HttpRequest.BodyPublishers.ofString(parts[2])).build(),
                        HttpResponse.BodyHandlers.ofString());
                System.out.println(resp.statusCode() + " Created");
            }
            case "delete" -> {
                if (parts.length < 2) { System.out.println("Usage: delete <key>"); return; }
                HttpResponse<String> resp = client.send(
                        HttpRequest.newBuilder().uri(URI.create(baseUrl + "/key/" + parts[1])).DELETE().build(),
                        HttpResponse.BodyHandlers.ofString());
                System.out.println(resp.statusCode() + " OK");
            }
            default -> System.out.println("Unknown command: " + cmd + ". Use: get, put, delete, exit");
        }
    }
}
