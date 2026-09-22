package com.restaurant.management.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.restaurant.management.dto.*;
import com.restaurant.management.service.EstoqueService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

@RestController
@RequestMapping("/api/v1/estoque")
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_GERENTE')")
public class EstoqueController {
    private final EstoqueService service;
    public EstoqueController(EstoqueService service) { this.service = service; }

    @GetMapping
    public PaginaResponse<PosicaoEstoqueResponse> listar(
            @RequestParam(defaultValue = "") @Size(max = 150) String filtro,
            @RequestParam(required = false) Boolean ativo,
            @RequestParam(defaultValue = "false") boolean baixo,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listar(filtro, ativo, baixo, page, size);
    }
    @GetMapping("/{id}/extrato")
    public PaginaResponse<MovimentacaoResponse> extrato(@PathVariable @Positive Long id,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.extrato(id, page, size);
    }
    @PostMapping("/{id}/movimentacoes")
    public MovimentacaoResponse movimentar(@PathVariable @Positive Long id, @Valid @RequestBody MovimentacaoRequest request) {
        return service.movimentar(id, request);
    }
    @PutMapping("/{id}/minimo")
    public PosicaoEstoqueResponse minimo(@PathVariable @Positive Long id, @Valid @RequestBody EstoqueMinimoRequest request) {
        return service.minimo(id, request);
    }
}

