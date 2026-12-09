package com.restaurant.management.service;

import com.restaurant.management.dto.RelatorioResponse;
import com.restaurant.management.repository.RelatorioRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

@Service
@PreAuthorize("hasAnyRole('ADMIN','GERENTE')")
public class RelatorioService {
    private final RelatorioRepository repository;
    public RelatorioService(RelatorioRepository repository) { this.repository = repository; }
    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public RelatorioResponse consultar(LocalDate inicio, LocalDate fim) {
        if (inicio == null || fim == null || fim.isBefore(inicio) || inicio.getYear()<2000 || fim.getYear()>9998)
            throw new IllegalArgumentException("Periodo invalido");
        var zona = ZoneId.of("America/Sao_Paulo");
        var de = inicio.atStartOfDay(zona).toInstant();
        var ate = fim.plusDays(1).atStartOfDay(zona).toInstant();
        var dias = repository.dias(de, ate);
        var total = dias.stream().map(RelatorioResponse.Dia::faturamento).reduce(BigDecimal.ZERO, BigDecimal::add);
        long clientes = dias.stream().mapToLong(RelatorioResponse.Dia::clientesAtendidos).sum();
        var ticket = clientes == 0 ? BigDecimal.ZERO.setScale(2) : total.divide(BigDecimal.valueOf(clientes), 2, RoundingMode.HALF_UP);
        return new RelatorioResponse(inicio, fim, total, clientes, repository.gramas(de, ate).movePointLeft(3), ticket,
                dias, repository.pagamentos(de, ate), repository.produtos(de, ate));
    }
}
