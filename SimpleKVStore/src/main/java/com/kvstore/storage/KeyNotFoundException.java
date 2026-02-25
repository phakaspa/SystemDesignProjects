package com.kvstore.storage;

public class KeyNotFoundException extends RuntimeException {
    public KeyNotFoundException(String msg) { super(msg); }
}
