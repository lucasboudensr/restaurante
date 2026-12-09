package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import com.restaurant.management.dto.ItemPesoRequest;
import com.restaurant.management.entity.*;
import com.restaurant.management.exception.*;
import com.restaurant.management.repository.*;

class PesagemServiceTests {
    final ComandaRepository comandas = mock(ComandaRepository.class);
    final ItemComandaRepository itens = mock(ItemComandaRepository.class);
    final ParametroSistemaRepository parametros = mock(ParametroSistemaRepository.class);
    final Comanda comanda = mock(Comanda.class);
    final ParametroSistema parametro = mock(ParametroSistema.class);
    final Instant agora = Instant.parse("2026-10-18T12:00:00Z");
    final ComandaService service = new ComandaService(comandas, Clock.fixed(agora, ZoneOffset.UTC), itens, parametros);
    final UUID chave = UUID.fromString("00000000-0000-0000-0000-000000000006");

    @BeforeEach void preparar() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("operador", "", List.of()));
        when(comandas.buscarPorNumeroParaAtualizacao(42)).thenReturn(Optional.of(comanda));
        when(comanda.getId()).thenReturn(9L);
        when(comanda.getNumero()).thenReturn(42);
        when(comanda.getStatus()).thenReturn(StatusComanda.LIVRE);
        when(parametros.buscarParaAtualizacao("PRECO_KG_REFEICAO")).thenReturn(Optional.of(parametro));
        when(itens.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
    }
    @AfterEach void limpar() { SecurityContextHolder.clearContext(); }

    @ParameterizedTest @CsvSource({"500,59.90,29.95", "1,5.00,0.01", "333,59.90,19.95", "1000,59.90,59.90", "1,0.01,0.00"})
    void calculaComHalfUpEPreservaAuditoria(int peso, String preco, String esperado) {
        when(parametro.getValor()).thenReturn(new BigDecimal(preco));
        var resposta = service.lancarPeso(42, new ItemPesoRequest(peso, chave));
        assertEquals(new BigDecimal(esperado), resposta.valor());
        assertEquals(new BigDecimal(preco), resposta.precoKg());
        assertEquals(peso, resposta.pesoEmGramas());
        assertEquals(TipoItem.PESO, resposta.tipo());
        assertEquals(agora, resposta.dataLancamento());
        verify(comanda).alterarStatus(StatusComanda.EM_USO, agora);
        var captor = org.mockito.ArgumentCaptor.forClass(ItemComanda.class);
        verify(itens).saveAndFlush(captor.capture());
        assertEquals("operador", captor.getValue().getOperador());
    }
    @Test void rejeitaPesoInvalidoSemPersistir() {
        for (Integer peso : new Integer[]{null, 0, -1}) {
            assertThrows(IllegalArgumentException.class, () -> service.lancarPeso(42, new ItemPesoRequest(peso, chave)));
        }
        verifyNoInteractions(itens, parametros);
    }
    @Test void rejeitaBloqueadaEComandaInexistente() {
        when(comanda.getStatus()).thenReturn(StatusComanda.BLOQUEADA);
        assertThrows(ComandaConflitoException.class, () -> service.lancarPeso(42, new ItemPesoRequest(500, chave)));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.lancarPeso(99, new ItemPesoRequest(500, chave)));
        verify(itens, never()).saveAndFlush(any());
        verifyNoInteractions(parametros);
    }
    @Test void permiteEmUsoERejeitaParametroAusenteSemAbrirComanda() {
        when(comanda.getStatus()).thenReturn(StatusComanda.EM_USO);
        when(parametro.getValor()).thenReturn(new BigDecimal("60.00"));
        service.lancarPeso(42, new ItemPesoRequest(500, chave));
        verify(itens).saveAndFlush(any());
        reset(comanda);
        when(parametros.buscarParaAtualizacao(any())).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> service.lancarPeso(42, new ItemPesoRequest(500, chave)));
        verify(comanda, never()).alterarStatus(any(), any());
    }
    @Test void reenvioRetornaOriginalMesmoComPrecoAlteradoERejeitaCorpoDiferente() {
        var original = new ItemComanda(comanda, 500, new BigDecimal("60.00"), new BigDecimal("30.00"), chave, "operador", agora);
        when(itens.findByChaveIdempotencia(chave)).thenReturn(Optional.of(original));
        assertEquals(new BigDecimal("30.00"), service.lancarPeso(42, new ItemPesoRequest(500, chave)).valor());
        assertThrows(ComandaConflitoException.class, () -> service.lancarPeso(42, new ItemPesoRequest(501, chave)));
        verify(itens, never()).saveAndFlush(any());
        verifyNoInteractions(parametros);
    }
}
