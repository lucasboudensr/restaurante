package com.restaurant.management.exception;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.restaurant.management.dto.ApiError;

import jakarta.servlet.http.HttpServletRequest;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(EstoqueException.class)
    public ResponseEntity<ApiError> tratarEstoque(EstoqueException exception, HttpServletRequest request) {
        return resposta(HttpStatus.CONFLICT, exception.getMessage(), request);
    }


    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ApiError> tratarNaoEncontrado(HttpServletRequest request) {
        return resposta(HttpStatus.NOT_FOUND, "Recurso não encontrado", request);
    }

    @ExceptionHandler({ConflitoException.class, org.springframework.dao.DataIntegrityViolationException.class,
            org.springframework.dao.ConcurrencyFailureException.class})
    public ResponseEntity<ApiError> tratarConflito(HttpServletRequest request) {
        return resposta(HttpStatus.CONFLICT, "Operação em conflito com os dados existentes", request);
    }

    @ExceptionHandler({org.springframework.web.bind.MethodArgumentNotValidException.class,
            org.springframework.web.method.annotation.HandlerMethodValidationException.class,
            jakarta.validation.ConstraintViolationException.class,
            org.springframework.http.converter.HttpMessageNotReadableException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
            org.springframework.web.bind.MissingServletRequestParameterException.class,
            IllegalArgumentException.class})
    public ResponseEntity<ApiError> tratarEntradaInvalida(HttpServletRequest request) {
        return resposta(HttpStatus.BAD_REQUEST, "Dados de entrada inválidos", request);
    }

    @ExceptionHandler({org.springframework.dao.DataAccessException.class, jakarta.persistence.PersistenceException.class})
    public ResponseEntity<ApiError> tratarFalhaPersistencia(HttpServletRequest request) {
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível concluir a operação", request);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> tratarNaoAutenticado(
            AuthenticationException exception, HttpServletRequest request) {
        return resposta(HttpStatus.UNAUTHORIZED, "Credenciais inválidas", request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> tratarAcessoNegado(
            AccessDeniedException exception, HttpServletRequest request) {
        return resposta(HttpStatus.FORBIDDEN, "Acesso negado", request);
    }

    private ResponseEntity<ApiError> resposta(
            HttpStatus status, String mensagem, HttpServletRequest request) {
        ApiError erro = new ApiError(
                Instant.now(), status.value(), status.getReasonPhrase(), mensagem, request.getRequestURI());
        return ResponseEntity.status(status).body(erro);
    }
}
