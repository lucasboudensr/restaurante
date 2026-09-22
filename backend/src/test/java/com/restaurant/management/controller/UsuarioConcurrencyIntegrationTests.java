package com.restaurant.management.controller;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import static org.springframework.http.MediaType.APPLICATION_JSON;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class UsuarioConcurrencyIntegrationTests {

    private static final String ADMIN_EMAIL = "admin.concorrencia@example.invalid";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PasswordEncoder encoder;

    @BeforeEach
    void prepararAdmin() {
        jdbc.update("""
                INSERT INTO tb_usuario (nome, email, senha)
                VALUES (?, ?, ?)
                """, "Admin concorrência", ADMIN_EMAIL, encoder.encode("Senha-Teste@123"));
        jdbc.update("""
                INSERT INTO tb_usuario_perfil (usuario_id, perfil_id)
                SELECT u.id, p.id FROM tb_usuario u, tb_perfil p
                WHERE u.email = ? AND p.nome = 'ROLE_ADMIN'
                """, ADMIN_EMAIL);
    }

    @Test
    void deveRetornar409ParaAtualizacaoComVersaoObsoleta() throws Exception {
        MvcResult criado = mvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/usuarios")
                        .with(user(ADMIN_EMAIL).roles("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"nome":"Usuário concorrente","email":"concorrente@example.invalid",
                                 "senha":"Senha-Teste@123","perfis":["ROLE_CAIXA"]}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.versao").value(0))
                .andReturn();

        Number id = JsonPath.read(criado.getResponse().getContentAsString(), "$.id");
        Number versao = JsonPath.read(criado.getResponse().getContentAsString(), "$.versao");
        String primeiraAtualizacao = """
                {"nome":"Primeira atualização","email":"concorrente@example.invalid",
                 "perfis":["ROLE_CAIXA"],"versao":%d}
                """.formatted(versao.longValue());
        mvc.perform(put("/api/v1/usuarios/{id}", id.longValue())
                .with(user(ADMIN_EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON)
                .content(primeiraAtualizacao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.versao").value(1));

        String atualizacaoObsoleta = """
                {"nome":"Atualização obsoleta","email":"concorrente@example.invalid",
                 "perfis":["ROLE_CAIXA"],"versao":%d}
                """.formatted(versao.longValue());
        mvc.perform(put("/api/v1/usuarios/{id}", id.longValue())
                .with(user(ADMIN_EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON)
                .content(atualizacaoObsoleta))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Operação em conflito com os dados existentes"));
    }

    @Test
    void deveRejeitarLoginComCamposExcessivamenteGrandes() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/auth/login")
                .contentType(APPLICATION_JSON)
                .content("""
                        {"email":"%s","senha":"válida"}
                        """.formatted("a".repeat(151) + "@example.invalid")))
                .andExpect(status().isBadRequest());

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/auth/login")
                .contentType(APPLICATION_JSON)
                .content("""
                        {"email":"admin.concorrencia@example.invalid","senha":"%s"}
                        """.formatted("a".repeat(73))))
                .andExpect(status().isBadRequest());
    }
}
