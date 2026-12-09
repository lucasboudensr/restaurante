package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.entity.StatusComanda;
import com.restaurant.management.exception.ComandaConflitoException;

@SpringBootTest
@Transactional
class ComandaPermissaoIntegrationTests {
    @Autowired ComandaService service;
    @Test @WithMockUser(roles="BALANCA")
    void balancaNaoBloqueiaNemLiberaComandas() {
        var comanda = service.listar().getFirst();
        assertThrows(AccessDeniedException.class, () -> service.bloquear(comanda.id(), comanda.versao()));
        assertThrows(AccessDeniedException.class, () -> service.desbloquear(comanda.id(), comanda.versao()));
        assertThrows(AccessDeniedException.class, () -> service.encerrarUso(comanda.id(), comanda.versao()));
    }
    @Test @WithMockUser(roles="CAIXA")
    void cicloDeUsoRecusaComandaBloqueada() {
        var comanda = service.listar().getFirst();
        var bloqueada = service.bloquear(comanda.id(), comanda.versao());
        assertThrows(ComandaConflitoException.class, () -> service.iniciarUso(bloqueada.id(), bloqueada.versao()));
    }
    @Test @WithMockUser(roles="CAIXA")
    void cicloDeUsoAtualizaVersaoEEstado() {
        var livre = service.listar().getFirst();
        var emUso = service.iniciarUso(livre.id(), livre.versao());
        assertEquals(StatusComanda.EM_USO, emUso.status());
        assertEquals(livre.versao() + 1, emUso.versao());
        var encerrada = service.encerrarUso(emUso.id(), emUso.versao());
        assertEquals(StatusComanda.LIVRE, encerrada.status());
        assertEquals(emUso.versao() + 1, encerrada.versao());
    }
}
