package com.restaurant.management.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ComandaControllerIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired jakarta.persistence.EntityManager entityManager;
    private Long id;
    @BeforeEach void preparar() {
        id = jdbc.queryForObject("SELECT id FROM tb_comanda WHERE numero=1", Long.class);
        jdbc.update("UPDATE tb_comanda SET status='LIVRE', versao=0 WHERE id=?", id);
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GERENTE","CAIXA","BALANCA"})
    void deveConsultarCemComandasOrdenadas(String perfil) throws Exception {
        mvc.perform(get("/api/v1/comandas").with(user("operador").roles(perfil)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(100))
            .andExpect(jsonPath("$[0].numero").value(1)).andExpect(jsonPath("$[99].numero").value(100));
        mvc.perform(get("/api/v1/comandas/{id}", id).with(user("operador").roles(perfil)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("LIVRE"));
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GERENTE","CAIXA"})
    void deveOperarERejeitarVersaoAntiga(String perfil) throws Exception {
        var auth = user("operador").roles(perfil);
        mvc.perform(patch("/api/v1/comandas/{id}/bloquear", id).with(auth)
            .contentType(APPLICATION_JSON).content("{\"versao\":0}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("BLOQUEADA"))
            .andExpect(jsonPath("$.versao").value(1));
        mvc.perform(patch("/api/v1/comandas/{id}/desbloquear", id).with(auth)
            .contentType(APPLICATION_JSON).content("{\"versao\":0}"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("Recarregue")));
        mvc.perform(patch("/api/v1/comandas/{id}/desbloquear", id).with(auth)
            .contentType(APPLICATION_JSON).content("{\"versao\":1}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("LIVRE"))
            .andExpect(jsonPath("$.versao").value(2));
    }
    @Test void deveProtegerOperacoesEValidarEntrada() throws Exception {
        mvc.perform(get("/api/v1/comandas")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/comandas").with(user("x").roles("OUTRO"))).andExpect(status().isForbidden());
        for (String acao : new String[]{"bloquear","desbloquear"}) {
            mvc.perform(patch("/api/v1/comandas/{id}/{acao}", id, acao).with(user("x").roles("BALANCA"))
                .contentType(APPLICATION_JSON).content("{\"versao\":0}")).andExpect(status().isForbidden());
            for (String corpo : new String[]{"{}", "{\"versao\":-1}", "{\"versao\":null}"}) {
                mvc.perform(patch("/api/v1/comandas/{id}/{acao}", id, acao).with(user("x").roles("CAIXA"))
                    .contentType(APPLICATION_JSON).content(corpo)).andExpect(status().isBadRequest());
            }
        }
        mvc.perform(get("/api/v1/comandas/0").with(user("x").roles("CAIXA"))).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/comandas/999999").with(user("x").roles("CAIXA"))).andExpect(status().isNotFound());
    }
    @Test void deveRecusarBloqueioEmUsoEDesbloqueioLivre() throws Exception {
        var auth = user("x").roles("CAIXA");
        mvc.perform(patch("/api/v1/comandas/{id}/desbloquear", id).with(auth)
            .contentType(APPLICATION_JSON).content("{\"versao\":0}")).andExpect(status().isConflict());
        jdbc.update("UPDATE tb_comanda SET status='EM_USO' WHERE id=?", id);
        entityManager.clear();
        mvc.perform(patch("/api/v1/comandas/{id}/bloquear", id).with(auth)
            .contentType(APPLICATION_JSON).content("{\"versao\":0}")).andExpect(status().isConflict());
    }
    @Test void seedRepetidoNaoDuplicaNemResetaEstado() {
        jdbc.update("UPDATE tb_comanda SET status='BLOQUEADA', versao=3 WHERE id=?", id);
        var recurso = new org.springframework.core.io.ClassPathResource("db/migration/R__inserir_comandas.sql");
        org.springframework.jdbc.datasource.init.ResourceDatabasePopulator seed =
            new org.springframework.jdbc.datasource.init.ResourceDatabasePopulator(recurso);
        seed.execute(java.util.Objects.requireNonNull(jdbc.getDataSource()));
        assertEquals(100, jdbc.queryForObject("SELECT COUNT(*) FROM tb_comanda", Integer.class));
        assertEquals("BLOQUEADA", jdbc.queryForObject("SELECT status FROM tb_comanda WHERE id=?", String.class, id));
        assertEquals(3L, jdbc.queryForObject("SELECT versao FROM tb_comanda WHERE id=?", Long.class, id));
    }
}
