package com.restaurant.management.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Import(AuthControllerIntegrationTests.RotaAdminParaTeste.class)
class AuthControllerIntegrationTests {

    private static final String EMAIL_ADMIN = "admin.teste@restaurante.local";
    private static final String SENHA_ADMIN = "Admin-Teste@123";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @BeforeEach
    void criarUsuariosDeTesteComSenhasProtegidas() {
        criarUsuario(EMAIL_ADMIN, SENHA_ADMIN, "ROLE_ADMIN");
        criarUsuario("caixa.teste@restaurante.local", "Caixa-Teste@123", "ROLE_CAIXA");
    }

    @Test
    void loginAdminDeveRetornarTokenValidoSemExporSenhaEAcessarRotaAdmin() throws Exception {
        String hashPersistido = jdbcTemplate.queryForObject(
                "SELECT senha FROM tb_usuario WHERE email = ?", String.class, EMAIL_ADMIN);
        assertThat(hashPersistido).isNotEqualTo(SENHA_ADMIN);
        assertThat(passwordEncoder.matches(SENHA_ADMIN, hashPersistido)).isTrue();

        MvcResult resultado = login(EMAIL_ADMIN, SENHA_ADMIN)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tipo").value("Bearer"))
                .andExpect(jsonPath("$.expiraEmSegundos").value(3600))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andReturn();

        String resposta = resultado.getResponse().getContentAsString();
        assertThat(resposta).doesNotContain(SENHA_ADMIN).doesNotContain(hashPersistido);
        String token = com.jayway.jsonpath.JsonPath.read(resposta, "$.token");
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL_ADMIN))
                .andExpect(jsonPath("$.perfis[0]").value("ROLE_ADMIN"));
        mockMvc.perform(get("/api/v1/test/admin").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void senhaIncorretaDeveRetornar401ComMensagemAmigavel() throws Exception {
        login(EMAIL_ADMIN, "senha-incorreta")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Credenciais inválidas"))
                .andExpect(jsonPath("$.senha").doesNotExist());
    }

    @Test
    void perfilCaixaDeveReceber403AoAcessarRotaAdmin() throws Exception {
        MvcResult resultado = login("caixa.teste@restaurante.local", "Caixa-Teste@123")
                .andExpect(status().isOk())
                .andReturn();
        String token = com.jayway.jsonpath.JsonPath.read(
                resultado.getResponse().getContentAsString(), "$.token");

        mockMvc.perform(get("/api/v1/test/admin").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.mensagem").value("Acesso negado"))
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.caminho").value("/api/v1/test/admin"));
    }

    @Test
    void tokenDeUsuarioDesativadoDeveReceber401() throws Exception {
        String token = tokenDoLogin(EMAIL_ADMIN, SENHA_ADMIN);
        jdbcTemplate.update("UPDATE tb_usuario SET ativo = FALSE WHERE email = ?", EMAIL_ADMIN);
        entityManager.clear();

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Autenticação necessária"));
    }

    @Test
    void tokenDeUsuarioRemovidoDeveReceber401EmVezDe500() throws Exception {
        String token = tokenDoLogin(EMAIL_ADMIN, SENHA_ADMIN);
        jdbcTemplate.update(
                "DELETE FROM tb_usuario_perfil WHERE usuario_id = (SELECT id FROM tb_usuario WHERE email = ?)",
                EMAIL_ADMIN);
        jdbcTemplate.update("DELETE FROM tb_usuario WHERE email = ?", EMAIL_ADMIN);
        entityManager.clear();

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String senha) throws Exception {
        String corpo = "{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}";
        return mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private String tokenDoLogin(String email, String senha) throws Exception {
        MvcResult resultado = login(email, senha).andExpect(status().isOk()).andReturn();
        return com.jayway.jsonpath.JsonPath.read(resultado.getResponse().getContentAsString(), "$.token");
    }

    private void criarUsuario(String email, String senha, String perfil) {
        jdbcTemplate.update(
                "INSERT INTO tb_usuario (nome, email, senha, ativo) VALUES (?, ?, ?, TRUE) "
                        + "ON CONFLICT (email) DO UPDATE SET senha = EXCLUDED.senha, ativo = TRUE",
                "Usuário Teste", email, passwordEncoder.encode(senha));
        jdbcTemplate.update(
                "INSERT INTO tb_usuario_perfil (usuario_id, perfil_id) "
                        + "SELECT u.id, p.id FROM tb_usuario u JOIN tb_perfil p ON p.nome = ? "
                        + "WHERE u.email = ? ON CONFLICT DO NOTHING",
                perfil, email);
    }

    @RestController
    @RequestMapping("/api/v1/test")
    static class RotaAdminParaTeste {
        @GetMapping("/admin")
        @PreAuthorize("hasRole('ADMIN')")
        String admin() {
            return "ok";
        }
    }
}
