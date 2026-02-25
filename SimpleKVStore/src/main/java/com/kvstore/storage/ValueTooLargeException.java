package com.kvstore.storage;

public class ValueTooLargeException extends RuntimeException {
    public ValueTooLargeException(String msg) { super(msg); }
}
