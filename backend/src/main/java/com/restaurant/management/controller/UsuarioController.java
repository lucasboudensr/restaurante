package com.restaurant.management.controller;

import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.restaurant.management.dto.PaginaResponse;
import com.restaurant.management.dto.UsuarioAtivoRequest;
import com.restaurant.management.dto.UsuarioAtualizacaoRequest;
import com.restaurant.management.dto.UsuarioCriacaoRequest;
import com.restaurant.management.dto.UsuarioResponse;
import com.restaurant.management.service.UsuarioService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/v1/usuarios")
@PreAuthorize("hasRole('ROLE_ADMIN')")
public class UsuarioController {
    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @GetMapping
    public PaginaResponse<UsuarioResponse> listar(
            @RequestParam(defaultValue = "") @Size(max = 150) String filtro,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listar(filtro, page, size);
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscar(@PathVariable @Positive Long id) {
        return service.buscar(id);
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> criar(@Valid @RequestBody UsuarioCriacaoRequest request) {
        UsuarioResponse usuario = service.criar(request);
        return ResponseEntity.created(URI.create("/api/v1/usuarios/" + usuario.id())).body(usuario);
    }

    @PutMapping("/{id}")
    public UsuarioResponse atualizar(@PathVariable @Positive Long id,
            @Valid @RequestBody UsuarioAtualizacaoRequest request) {
        return service.atualizar(id, request);
    }

    @PatchMapping("/{id}/ativo")
    public UsuarioResponse alterarAtivo(@PathVariable @Positive Long id,
            @Valid @RequestBody UsuarioAtivoRequest request) {
        return service.alterarAtivo(id, request.ativo(), request.versao());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> inativar(@PathVariable @Positive Long id) {
        service.alterarAtivo(id, false, null);
        return ResponseEntity.noContent().build();
    }
}
