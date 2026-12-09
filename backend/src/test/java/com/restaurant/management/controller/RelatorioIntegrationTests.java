package com.restaurant.management.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc
class RelatorioIntegrationTests {
    @Autowired MockMvc mvc;
    private static final String URL = "/api/v1/relatorios?inicio=2000-01-01&fim=2000-01-01";
    @Test void exigeGestorETrataPeriodoVazio() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
        for (String role : new String[]{"CAIXA", "BALANCA"})
            mvc.perform(get(URL).with(user("operador").roles(role))).andExpect(status().isForbidden());
        for (String role : new String[]{"ADMIN", "GERENTE"})
            mvc.perform(get(URL).with(user("gestor").roles(role))).andExpect(status().isOk())
                .andExpect(jsonPath("$.clientesAtendidos").value(0))
                .andExpect(jsonPath("$.ticketMedio").value(0))
                .andExpect(jsonPath("$.pagamentos").isEmpty());
        mvc.perform(get("/api/v1/relatorios?inicio=2026-02-02&fim=2026-01-01")
                .with(user("gestor").roles("GERENTE"))).andExpect(status().isBadRequest());
    }
}
