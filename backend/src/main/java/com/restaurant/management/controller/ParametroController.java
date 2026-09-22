package com.restaurant.management.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.restaurant.management.dto.PrecoKgRequest;
import com.restaurant.management.dto.PrecoKgResponse;
import com.restaurant.management.service.ParametroService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/parametros")
@PreAuthorize("hasRole('ROLE_ADMIN')")
public class ParametroController {
    private final ParametroService service;

    public ParametroController(ParametroService service) {
        this.service = service;
    }

    @GetMapping("/preco-kg")
    public PrecoKgResponse buscarPrecoKg() {
        return service.buscarPrecoKg();
    }

    @PutMapping("/preco-kg")
    public PrecoKgResponse atualizarPrecoKg(@Valid @RequestBody PrecoKgRequest request) {
        return service.atualizarPrecoKg(request);
    }
}
