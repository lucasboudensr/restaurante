package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import com.restaurant.management.dto.ItemPesoRequest;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.*;

class PesagemPrecisaoTests {
    @Test void utilizaPrecisaoDoPostgresParaPreservarHorarioNoReenvio() {
        var comandas = mock(ComandaRepository.class);
        var itens = mock(ItemComandaRepository.class);
        var parametros = mock(ParametroSistemaRepository.class);
        var comanda = mock(Comanda.class);
        var parametro = mock(ParametroSistema.class);
        var agora = Instant.parse("2026-10-18T12:00:00.123456789Z");
        when(comandas.buscarPorNumeroParaAtualizacao(42)).thenReturn(Optional.of(comanda));
        when(comanda.getNumero()).thenReturn(42);
        when(comanda.getStatus()).thenReturn(StatusComanda.LIVRE);
        when(parametros.buscarParaAtualizacao("PRECO_KG_REFEICAO")).thenReturn(Optional.of(parametro));
        when(parametro.getValor()).thenReturn(new BigDecimal("59.90"));
        when(itens.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        var service = new ComandaService(comandas, Clock.fixed(agora, ZoneOffset.UTC), itens, parametros);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("operador", "", List.of()));
        try {
            var resposta = service.lancarPeso(42, new ItemPesoRequest(500, UUID.randomUUID()));
            assertEquals(Instant.parse("2026-10-18T12:00:00.123456Z"), resposta.dataLancamento());
            verify(comanda).alterarStatus(StatusComanda.EM_USO, resposta.dataLancamento());
        } finally { SecurityContextHolder.clearContext(); }
    }
}
