package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.*;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.dao.OptimisticLockingFailureException;
import com.restaurant.management.entity.*;
import com.restaurant.management.exception.*;
import com.restaurant.management.repository.ComandaRepository;

class ComandaServiceTests {
    private final ComandaRepository repository = mock(ComandaRepository.class);
    private final Comanda comanda = mock(Comanda.class);
    private final Instant agora = Instant.parse("2026-09-25T12:00:00Z");
    private final ComandaService service = new ComandaService(repository, Clock.fixed(agora, ZoneOffset.UTC));
    @BeforeEach void preparar() {
        when(repository.findById(1L)).thenReturn(Optional.of(comanda));
        when(repository.saveAndFlush(comanda)).thenReturn(comanda);
        when(comanda.getVersao()).thenReturn(0L);
    }
    @Test void deveBloquearEDesbloquearComInstanteExplicito() {
        when(comanda.getStatus()).thenReturn(StatusComanda.LIVRE);
        service.bloquear(1L, 0L);
        verify(comanda).alterarStatus(StatusComanda.BLOQUEADA, agora);
        when(comanda.getStatus()).thenReturn(StatusComanda.BLOQUEADA);
        service.desbloquear(1L, 0L);
        verify(comanda).alterarStatus(StatusComanda.LIVRE, agora);
    }
    @Test void deveIniciarEEncerrarUso() {
        when(comanda.getStatus()).thenReturn(StatusComanda.LIVRE);
        service.iniciarUso(1L, 0L);
        verify(comanda).alterarStatus(StatusComanda.EM_USO, agora);
        when(comanda.getStatus()).thenReturn(StatusComanda.EM_USO);
        service.encerrarUso(1L, 0L);
        verify(comanda).alterarStatus(StatusComanda.LIVRE, agora);
    }
    @ParameterizedTest @EnumSource(StatusComanda.class)
    void deveRecusarTodasAsTransicoesInvalidas(StatusComanda status) {
        when(comanda.getStatus()).thenReturn(status);
        if (status != StatusComanda.LIVRE) {
            assertThrows(ComandaConflitoException.class, () -> service.bloquear(1L, 0L));
            assertThrows(ComandaConflitoException.class, () -> service.iniciarUso(1L, 0L));
        }
        if (status != StatusComanda.BLOQUEADA)
            assertThrows(ComandaConflitoException.class, () -> service.desbloquear(1L, 0L));
        if (status != StatusComanda.EM_USO)
            assertThrows(ComandaConflitoException.class, () -> service.encerrarUso(1L, 0L));
        verify(repository, never()).saveAndFlush(any());
    }
    @Test void deveRecusarVersaoObsoletaEAusente() {
        assertThrows(ComandaConflitoException.class, () -> service.bloquear(1L, 1L));
        assertThrows(ComandaConflitoException.class, () -> service.bloquear(1L, null));
        verify(repository, never()).saveAndFlush(any());
    }
    @Test void deveTraduzirConflitoDuranteFlush() {
        when(comanda.getStatus()).thenReturn(StatusComanda.LIVRE);
        when(repository.saveAndFlush(comanda)).thenThrow(new OptimisticLockingFailureException("interno"));
        assertTrue(assertThrows(ComandaConflitoException.class, () -> service.bloquear(1L, 0L))
                .getMessage().contains("Recarregue"));
    }
    @Test void deveInformarComandaInexistente() {
        when(repository.findById(1L)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscar(1L));
    }
}
