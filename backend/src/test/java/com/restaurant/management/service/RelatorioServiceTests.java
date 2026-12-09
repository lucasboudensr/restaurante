package com.restaurant.management.service;

import com.restaurant.management.dto.RelatorioResponse.Dia;
import com.restaurant.management.repository.RelatorioRepository;
import java.math.BigDecimal;
import java.time.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RelatorioServiceTests {
    @Test void consolidaPeriodoEmSaoPauloSemDivisaoPorZero() {
        var repository = mock(RelatorioRepository.class);
        var service = new RelatorioService(repository);
        var dia = LocalDate.of(2026, 10, 1);
        var de = Instant.parse("2026-10-01T03:00:00Z");
        var ate = Instant.parse("2026-10-02T03:00:00Z");
        when(repository.gramas(de, ate)).thenReturn(BigDecimal.ZERO);
        var vazio = service.consultar(dia, dia);
        assertEquals(0, vazio.clientesAtendidos());
        assertEquals(new BigDecimal("0.00"), vazio.ticketMedio());
        when(repository.dias(de, ate)).thenReturn(List.of(new Dia(dia, new BigDecimal("100.00"), 3)));
        when(repository.gramas(de, ate)).thenReturn(new BigDecimal("1250"));
        var resultado = service.consultar(dia, dia);
        assertEquals(new BigDecimal("100.00"), resultado.faturamento());
        assertEquals(new BigDecimal("33.33"), resultado.ticketMedio());
        assertEquals(new BigDecimal("1.250"), resultado.quilogramasComercializados());
        verify(repository, times(2)).pagamentos(de, ate);
        verify(repository, times(2)).produtos(de, ate);
    }
    @Test void rejeitaPeriodoInvalidoAntesDaConsulta() {
        var repository = mock(RelatorioRepository.class);
        var service = new RelatorioService(repository);
        var dia = LocalDate.of(2026, 10, 1);
        assertThrows(IllegalArgumentException.class, () -> service.consultar(dia, dia.minusDays(1)));
        assertThrows(IllegalArgumentException.class, () -> service.consultar(null, dia));
        verifyNoInteractions(repository);
    }
}
