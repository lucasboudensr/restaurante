package com.restaurant.management.controller;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class HistoricoVendasContratoIntegrationTests {
    @Autowired MockMvc mvc;

    @Test void historicoUsaOMesmoContratoDePaginacaoDasDemaisListagens() throws Exception {
        mvc.perform(get("/api/v1/vendas?page=0&size=5").with(user("gestor").roles("GERENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.number").value(0))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andExpect(jsonPath("$.totalPages").isNumber())
                .andExpect(jsonPath("$.pageable").doesNotExist());
    }

    @Test void erroContinuaEmJsonQuandoOClientePedePdf() throws Exception {
        mvc.perform(get("/api/v1/vendas/9223372036854775807/comprovante/pdf")
                        .accept(MediaType.APPLICATION_PDF).with(user("gestor").roles("GERENTE")))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.mensagem").value("Recurso não encontrado"));
    }
}
