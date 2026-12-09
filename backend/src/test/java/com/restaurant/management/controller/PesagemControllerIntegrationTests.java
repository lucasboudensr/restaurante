package com.restaurant.management.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.util.UUID;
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
class PesagemControllerIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @BeforeEach void preparar() {
        jdbc.update("UPDATE tb_comanda SET status='LIVRE' WHERE numero=42");
        jdbc.update("UPDATE tb_parametro_sistema SET valor=5.00 WHERE chave='PRECO_KG_REFEICAO'");
    }
    String corpo(String peso, UUID chave) {
        return "{\"pesoEmGramas\":" + peso + ",\"chaveIdempotencia\":\"" + chave + "\"}";
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN", "GERENTE", "CAIXA", "BALANCA"})
    void registraAbreComandaEPreservaPrecoOriginalNoReenvio(String perfil) throws Exception {
        UUID chave = UUID.randomUUID();
        var auth = user("operador").roles(perfil);
        mvc.perform(get("/api/v1/comandas/pesagem/preco-kg").with(auth))
            .andExpect(status().isOk()).andExpect(jsonPath("$.precoKg").value("5.00"));
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(auth)
            .contentType(APPLICATION_JSON).content(corpo("1", chave)))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.valor").value("0.01"))
            .andExpect(jsonPath("$.numeroComanda").value(42)).andExpect(jsonPath("$.tipo").value("PESO"));
        assertEquals("EM_USO", jdbc.queryForObject("SELECT status FROM tb_comanda WHERE numero=42", String.class));
        jdbc.update("UPDATE tb_parametro_sistema SET valor=99.00 WHERE chave='PRECO_KG_REFEICAO'");
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(auth)
            .contentType(APPLICATION_JSON).content(corpo("1", chave)))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.precoKg").value("5.00"));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM tb_item_comanda WHERE chave_idempotencia=?", Integer.class, chave));
        assertEquals("operador", jdbc.queryForObject("SELECT operador FROM tb_item_comanda WHERE chave_idempotencia=?", String.class, chave));
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(auth)
            .contentType(APPLICATION_JSON).content(corpo("2", chave))).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(auth)
            .contentType(APPLICATION_JSON).content(corpo("500", UUID.randomUUID()))).andExpect(status().isCreated());
    }
    @ParameterizedTest @ValueSource(strings={"0", "-1", "null", "1.5", "2147483648", "\"abc\""})
    void rejeitaPesoInvalido(String peso) throws Exception {
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(user("x").roles("BALANCA"))
            .contentType(APPLICATION_JSON).content(corpo(peso, UUID.randomUUID()))).andExpect(status().isBadRequest());
        assertEquals("LIVRE", jdbc.queryForObject("SELECT status FROM tb_comanda WHERE numero=42", String.class));
    }
    @ParameterizedTest @ValueSource(strings={"{}", "{\"pesoEmGramas\":500}", "{\"pesoEmGramas\":500,\"chaveIdempotencia\":\"invalida\"}"})
    void exigeChaveDeIdempotenciaValida(String corpo) throws Exception {
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(user("x").roles("BALANCA"))
            .contentType(APPLICATION_JSON).content(corpo)).andExpect(status().isBadRequest());
    }
    @ParameterizedTest @ValueSource(strings={"0,5.00,0.00", "-1,5.00,0.00", "500,0.00,0.00", "500,5.00,99.00"})
    void bancoRejeitaPesoPrecoOuCalculoInconsistente(String valores) {
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> jdbc.update(
            "INSERT INTO tb_item_comanda (comanda_id,tipo,peso_em_gramas,preco_kg,valor,chave_idempotencia,operador,data_lancamento) "
            + "SELECT id,'PESO'," + valores + ",?,'operador',TIMESTAMPTZ '2026-10-18 12:00:00+00' FROM tb_comanda WHERE numero=42",
            UUID.randomUUID()));
    }
    @Test void rejeitaBloqueadaInexistenteESemPermissao() throws Exception {
        String body = corpo("500", UUID.randomUUID());
        jdbc.update("UPDATE tb_comanda SET status='BLOQUEADA' WHERE numero=42");
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(user("x").roles("BALANCA"))
            .contentType(APPLICATION_JSON).content(body)).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/comandas/999999/itens/peso").with(user("x").roles("BALANCA"))
            .contentType(APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/comandas/42/itens/peso").contentType(APPLICATION_JSON).content(body))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/comandas/42/itens/peso").with(user("x").roles("OUTRO"))
            .contentType(APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/comandas/pesagem/preco-kg").with(user("x").roles("OUTRO")))
            .andExpect(status().isForbidden());
    }
}
