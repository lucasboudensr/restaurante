package com.restaurant.management.exception;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.restaurant.management.dto.ApiError;

import jakarta.servlet.http.HttpServletRequest;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(DocumentoGeracaoException.class)
    public ResponseEntity<ApiError> tratarDocumento(DocumentoGeracaoException exception, HttpServletRequest request) {
        registrarFalha(exception, request);
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível gerar o documento", request);
    }
    @ExceptionHandler(VendaException.class)
    public ResponseEntity<ApiError> tratarVenda(VendaException exception, HttpServletRequest request) {
        return resposta(HttpStatus.CONFLICT, exception.getMessage(), request);
    }
    @ExceptionHandler(ComandaConflitoException.class)
    public ResponseEntity<ApiError> tratarComanda(ComandaConflitoException exception, HttpServletRequest request) {
        return resposta(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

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

    // Falha interna ao consultar a conta (banco indisponível, por exemplo) não significa credencial inválida.
    @ExceptionHandler({org.springframework.dao.DataAccessException.class, jakarta.persistence.PersistenceException.class,
            org.springframework.transaction.TransactionException.class, InternalAuthenticationServiceException.class})
    public ResponseEntity<ApiError> tratarFalhaInterna(Exception exception, HttpServletRequest request) {
        registrarFalha(exception, request);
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

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> tratarDemais(Exception exception, HttpServletRequest request) {
        // Rota inexistente, método ou tipo de conteúdo não suportado já informam o próprio status.
        if (exception instanceof ErrorResponse erro && erro.getStatusCode().is4xxClientError()) {
            HttpStatus status = HttpStatus.resolve(erro.getStatusCode().value());
            if (status != null) return resposta(status, mensagemRequisicao(status), request, erro.getHeaders());
        }
        registrarFalha(exception, request);
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "Não foi possível concluir a operação", request);
    }

    private static String mensagemRequisicao(HttpStatusCode status) {
        return switch (status.value()) {
            case 404 -> "Recurso não encontrado";
            case 405 -> "Método não permitido para este recurso";
            case 415 -> "Tipo de conteúdo não suportado";
            default -> "Requisição inválida";
        };
    }

    /** Registra somente os tipos e a origem: mensagens de exceção podem conter dados pessoais. */
    private static void registrarFalha(Exception exception, HttpServletRequest request) {
        Throwable raiz = org.springframework.core.NestedExceptionUtils.getMostSpecificCause(exception);
        StackTraceElement[] pilha = raiz.getStackTrace();
        LOG.error("Falha em {} {}: {} (causa: {}, origem: {})", request.getMethod(), request.getRequestURI(),
                exception.getClass().getName(), raiz.getClass().getName(), pilha.length == 0 ? "desconhecida" : pilha[0]);
    }

    private ResponseEntity<ApiError> resposta(
            HttpStatus status, String mensagem, HttpServletRequest request) {
        return resposta(status, mensagem, request, HttpHeaders.EMPTY);
    }

    private ResponseEntity<ApiError> resposta(
            HttpStatus status, String mensagem, HttpServletRequest request, HttpHeaders headers) {
        ApiError erro = new ApiError(
                Instant.now(), status.value(), status.getReasonPhrase(), mensagem, request.getRequestURI());
        // Tipo explícito: o erro continua legível quando o cliente pediu PDF ou DOCX.
        return ResponseEntity.status(status).headers(headers).contentType(MediaType.APPLICATION_JSON).body(erro);
    }
}
