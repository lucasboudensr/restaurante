package com.restaurant.management.controller;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.repository.ComandaRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ComandaRevisaoIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired ComandaRepository comandas;

    @Test void retornarAoMesmoEstadoNaoPermiteReutilizarVersaoAntiga() throws Exception {
        var comanda = comandas.findAllByOrderByNumeroAsc().getFirst();
        var auth = user("operador").roles("CAIXA");
        Long id = comanda.getId();
        long versao = comanda.getVersao();
        mvc.perform(patch("/api/v1/comandas/{id}/bloquear", id).with(auth)
                .contentType(APPLICATION_JSON).content("{\"versao\":" + versao + "}"))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/comandas/{id}/desbloquear", id).with(auth)
                .contentType(APPLICATION_JSON).content("{\"versao\":" + (versao + 1) + "}"))
                .andExpect(status().isOk());
        mvc.perform(patch("/api/v1/comandas/{id}/bloquear", id).with(auth)
                .contentType(APPLICATION_JSON).content("{\"versao\":" + versao + "}"))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/comandas/{id}", id).with(auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("LIVRE"))
                .andExpect(jsonPath("$.versao").value(versao + 2));
    }

    @Test void versaoFracionariaOuForaDoLimiteNaoPodeSerTruncada() throws Exception {
        Long id = comandas.findAllByOrderByNumeroAsc().getFirst().getId();
        for (String versao : new String[]{"0.5", "9223372036854775808", "true", "[]", "{}"}) {
            mvc.perform(patch("/api/v1/comandas/{id}/bloquear", id)
                    .with(user("operador").roles("CAIXA")).contentType(APPLICATION_JSON)
                    .content("{\"versao\":" + versao + "}")).andExpect(status().isBadRequest());
        }
    }

    @Test void naoAutenticadoNaoPodeAlterarMesmoComVersaoValida() throws Exception {
        Long id = comandas.findAllByOrderByNumeroAsc().getFirst().getId();
        for (String acao : new String[]{"bloquear", "desbloquear"}) {
            mvc.perform(patch("/api/v1/comandas/{id}/{acao}", id, acao)
                    .contentType(APPLICATION_JSON).content("{\"versao\":0}"))
                    .andExpect(status().isUnauthorized());
        }
    }
}
