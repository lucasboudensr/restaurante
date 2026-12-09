package com.restaurant.management.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.service.ComandaService;
import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@WithMockUser(username = "caixa-liberacao", roles = "CAIXA")
class LiberacaoComandaIntegrationTests {
    private static final int NUMERO = 94;
    @Autowired MockMvc mvc;
    @Autowired ComandaService comandas;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entityManager;

    private Long lancar() {
        return comandas.lancarPeso(NUMERO, new ItemPesoRequest(500, UUID.randomUUID())).id();
    }
    private ComandaResponse comanda() { return comandas.obterExtratoComanda(NUMERO).comanda(); }
    private ResultActions liberar(Long id, Object versao, String perfil) throws Exception {
        // MockMvc limpa o contexto ao terminar; as conferências seguintes usam o operador do teste.
        var operador = SecurityContextHolder.getContext().getAuthentication();
        try {
            return mvc.perform(patch("/api/v1/comandas/{id}/liberar", id).with(user("operador").roles(perfil))
                    .contentType(MediaType.APPLICATION_JSON).content("{\"versao\":" + versao + "}"));
        } finally {
            SecurityContextHolder.getContext().setAuthentication(operador);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"ADMIN", "GERENTE", "CAIXA"})
    void liberaUsoCanceladoSemLevarOsItensAoProximoExtrato(String perfil) throws Exception {
        Long item = lancar();
        comandas.cancelarItem(NUMERO, item, new CancelarItemRequest("Pesagem na comanda errada"));
        var emUso = comanda();

        liberar(emUso.id(), emUso.versao(), perfil).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LIVRE"));

        assertThat(comandas.obterExtratoComanda(NUMERO).itens()).isEmpty();
        Long novo = lancar();
        assertThat(comandas.obterExtratoComanda(NUMERO).itens()).extracting(ItemComandaResponse::id).containsExactly(novo);
        entityManager.flush();
        var historico = jdbc.queryForMap("SELECT status, justificativa, data_encerramento FROM tb_item_comanda WHERE id = ?", item);
        assertThat(historico.get("status")).isEqualTo("CANCELADO");
        assertThat(historico.get("justificativa")).isEqualTo("Pesagem na comanda errada");
        assertThat(historico.get("data_encerramento")).isNotNull();
    }

    @Test void recusaComandaComItemAtivo() throws Exception {
        lancar();
        Long cancelado = lancar();
        comandas.cancelarItem(NUMERO, cancelado, new CancelarItemRequest("Engano"));
        var emUso = comanda();
        liberar(emUso.id(), emUso.versao(), "CAIXA").andExpect(status().isConflict());
        assertThat(comanda().status()).isEqualTo(StatusComanda.EM_USO);
        assertThat(comandas.obterExtratoComanda(NUMERO).itens()).hasSize(2);
    }

    @Test void recusaVersaoObsoletaEntradaInvalidaEPerfilBalanca() throws Exception {
        comandas.cancelarItem(NUMERO, lancar(), new CancelarItemRequest("Engano"));
        var emUso = comanda();
        liberar(emUso.id(), emUso.versao(), "BALANCA").andExpect(status().isForbidden());
        liberar(emUso.id(), null, "CAIXA").andExpect(status().isBadRequest());
        liberar(emUso.id(), emUso.versao() + 1, "CAIXA").andExpect(status().isConflict());
        assertThat(comanda().status()).isEqualTo(StatusComanda.EM_USO);
    }

    @Test void bancoImpedeEncerrarItemAtivo() {
        Long item = lancar();
        assertThatThrownBy(() -> jdbc.update("UPDATE tb_item_comanda SET data_encerramento = now() WHERE id = ?", item))
                .rootCause().hasMessageContaining("ck_item_encerramento");
    }
}
