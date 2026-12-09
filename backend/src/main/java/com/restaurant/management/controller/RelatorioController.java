package com.restaurant.management.controller;

import com.restaurant.management.dto.RelatorioResponse;
import com.restaurant.management.service.RelatorioService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/relatorios")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
public class RelatorioController {
    private final RelatorioService service;
    public RelatorioController(RelatorioService service) { this.service=service; }
    @GetMapping
    public RelatorioResponse consultar(
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.consultar(inicio, fim);
    }
}
