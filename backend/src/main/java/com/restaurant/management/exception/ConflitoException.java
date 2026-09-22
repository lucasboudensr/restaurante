package com.restaurant.management.exception;

public class ConflitoException extends RuntimeException {
    public ConflitoException() {
        super("Operação em conflito com os dados existentes");
    }
}
