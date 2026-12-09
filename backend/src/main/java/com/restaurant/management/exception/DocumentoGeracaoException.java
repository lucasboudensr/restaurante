package com.restaurant.management.exception;

public class DocumentoGeracaoException extends RuntimeException {
    public DocumentoGeracaoException(Throwable causa) {
        super("Não foi possível gerar o documento", causa);
    }
}
