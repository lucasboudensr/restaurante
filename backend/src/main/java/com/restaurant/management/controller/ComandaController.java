package com.restaurant.management.controller;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.restaurant.management.dto.*;
import com.restaurant.management.service.ComandaService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

@RestController
@RequestMapping("/api/v1/comandas")
@PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA', 'BALANCA')")
public class ComandaController {
    private final ComandaService comandas;
    public ComandaController(ComandaService comandas) { this.comandas = comandas; }
    @GetMapping("/pesagem/preco-kg")
    public java.util.Map<String, String> precoKg() {
        return java.util.Map.of("precoKg", comandas.precoKgPesagem().toPlainString());
    }
    @PostMapping("/{numero}/itens/peso")
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public ItemPesoResponse lancarPeso(@PathVariable @Positive Integer numero,
            @Valid @RequestBody ItemPesoRequest request) {
        return comandas.lancarPeso(numero, request);
    }
    @GetMapping("/{numero}/extrato")
    public ComandaExtratoResponse extrato(@PathVariable @Positive Integer numero) {
        return comandas.obterExtratoComanda(numero);
    }
    @PostMapping("/{numero}/itens/unitarios")
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    public ComandaExtratoResponse adicionar(@PathVariable @Positive Integer numero,
            @Valid @RequestBody ItemUnitarioRequest request) {
        return comandas.adicionarProdutoUnitario(numero, request);
    }
    @PatchMapping("/{numero}/itens/{itemId}/cancelar")
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaExtratoResponse cancelar(@PathVariable @Positive Integer numero,
            @PathVariable @Positive Long itemId, @Valid @RequestBody CancelarItemRequest request) {
        return comandas.cancelarItem(numero, itemId, request);
    }
    @GetMapping
    public List<ComandaResponse> listar() { return comandas.listar(); }
    @GetMapping("/{id}")
    public ComandaResponse buscar(@PathVariable @Positive Long id) { return comandas.buscar(id); }
    @PatchMapping("/{id}/bloquear")
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse bloquear(@PathVariable @Positive Long id, @Valid @RequestBody ComandaVersaoRequest request) {
        return comandas.bloquear(id, request.versao());
    }
    @PatchMapping("/{id}/desbloquear")
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse desbloquear(@PathVariable @Positive Long id, @Valid @RequestBody ComandaVersaoRequest request) {
        return comandas.desbloquear(id, request.versao());
    }
    @PatchMapping("/{id}/liberar")
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse liberar(@PathVariable @Positive Long id, @Valid @RequestBody ComandaVersaoRequest request) {
        return comandas.encerrarUso(id, request.versao());
    }
}
