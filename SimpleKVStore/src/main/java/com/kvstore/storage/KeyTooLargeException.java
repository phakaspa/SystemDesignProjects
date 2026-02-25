package com.kvstore.storage;

public class KeyTooLargeException extends RuntimeException {
    public KeyTooLargeException(String msg) { super(msg); }
}
