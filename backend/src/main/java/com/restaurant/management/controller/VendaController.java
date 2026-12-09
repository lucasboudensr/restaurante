package com.restaurant.management.controller;
import com.restaurant.management.dto.*;
import com.restaurant.management.service.VendaService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
@RestController @RequestMapping("/api/v1/vendas")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE','CAIXA')")
public class VendaController {
 private final VendaService vendas;
 public VendaController(VendaService vendas){this.vendas=vendas;}
 @PostMapping("/finalizar") public VendaResponse finalizar(@Valid @RequestBody FinalizarVendaRequest request){return vendas.finalizar(request);}
}
