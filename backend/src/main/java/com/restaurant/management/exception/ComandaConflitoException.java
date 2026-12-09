package com.restaurant.management.exception;

public class ComandaConflitoException extends RuntimeException {
    public ComandaConflitoException() {
        super("A comanda foi alterada ou a transição não é válida. Recarregue a comanda antes de tentar novamente.");
    }
}
