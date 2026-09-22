package com.restaurant.management.controller;

import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.restaurant.management.dto.PaginaResponse;
import com.restaurant.management.dto.ProdutoRequest;
import com.restaurant.management.dto.ProdutoResponse;
import com.restaurant.management.service.ProdutoService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/produtos")
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_GERENTE')")
public class ProdutoController {
    private final ProdutoService service;

    public ProdutoController(ProdutoService service) {
        this.service = service;
    }

    @GetMapping
    public PaginaResponse<ProdutoResponse> listar(
            @RequestParam(defaultValue = "") @Size(max = 150) String filtro,
            @RequestParam(required = false) @Positive Long categoriaId,
            @RequestParam(required = false) Boolean ativo,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listar(filtro, categoriaId, ativo, page, size);
    }

    @GetMapping("/{id}")
    public ProdutoResponse buscar(@PathVariable @Positive Long id) {
        return service.buscar(id);
    }

    @GetMapping("/codigo-barras")
    public ProdutoResponse buscarPorCodigoBarras(@RequestParam @NotBlank @Size(max = 50) String codigo) {
        return service.buscarPorCodigoBarras(codigo);
    }

    @GetMapping("/codigo-barras/{codigo}")
    public ProdutoResponse buscarPorCodigoBarrasNoCaminho(
            @PathVariable @NotBlank @Size(max = 50) String codigo) {
        return service.buscarPorCodigoBarras(codigo);
    }

    @PostMapping
    public ResponseEntity<ProdutoResponse> criar(@Valid @RequestBody ProdutoRequest request) {
        ProdutoResponse produto = service.criar(request);
        return ResponseEntity.created(URI.create("/api/v1/produtos/" + produto.id())).body(produto);
    }

    @PutMapping("/{id}")
    public ProdutoResponse atualizar(@PathVariable @Positive Long id, @Valid @RequestBody ProdutoRequest request) {
        return service.atualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> inativar(@PathVariable @Positive Long id) {
        service.inativar(id);
        return ResponseEntity.noContent().build();
    }
}
