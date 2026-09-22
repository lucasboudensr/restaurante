package com.restaurant.management.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class RevisaoApiIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    private Long produto;
    private static final String EMAIL = "revisao@example.invalid";

    @BeforeEach void preparar() {
        jdbc.update("INSERT INTO tb_usuario(nome,email,senha) VALUES (?,?,?)", "Revisao", EMAIL, encoder.encode("Senha-Teste@123"));
        produto = jdbc.queryForObject("""
                INSERT INTO tb_produto(codigo_barras,nome,preco,categoria_id)
                SELECT 'revisao-api','Revisao',10,id FROM tb_categoria WHERE nome='Bebidas' RETURNING id
                """, Long.class);
    }

    @Test void deveRecusarQuantidadeFracionariaSemTruncar() throws Exception {
        mvc.perform(post("/api/v1/estoque/{id}/movimentacoes", produto).with(user(EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON).content("""
                    {"chave":"%s","tipo":"ENTRADA","quantidade":1.9,"justificativa":""}
                    """.formatted(UUID.randomUUID())))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT saldo FROM tb_produto WHERE id=?", Integer.class, produto)).isZero();
    }

    @Test void deveRecusarMinimoFracionario() throws Exception {
        mvc.perform(put("/api/v1/estoque/{id}/minimo", produto).with(user(EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON).content("{\"estoqueMinimo\":1.9}"))
                .andExpect(status().isBadRequest());
    }

    @Test void devePreservarUtf8NoErroDeAutenticacao() throws Exception {
        var response = mvc.perform(get("/api/v1/estoque")).andExpect(status().isUnauthorized()).andReturn().getResponse();
        assertThat(new String(response.getContentAsByteArray(), StandardCharsets.UTF_8)).contains("Autenticação necessária");
    }

    @Test void deveValidarLimiteBcryptEmBytesNoLogin() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"senha\":\"" + "é".repeat(37) + "\"}"))
                .andExpect(status().isBadRequest());
    }
}
