package com.restaurant.management.controller;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProdutoControllerIntegrationTests {

    private static final String ADMIN_EMAIL = "admin.produto@example.invalid";
    private static final String CODIGO = "7890000000001";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PasswordEncoder encoder;

    private Long categoriaId;

    @BeforeEach
    void prepararAdminECategoria() {
        jdbc.update("""
                INSERT INTO tb_usuario (nome, email, senha)
                VALUES (?, ?, ?)
                """, "Admin produto", ADMIN_EMAIL, encoder.encode("Senha-Teste@123"));
        jdbc.update("""
                INSERT INTO tb_usuario_perfil (usuario_id, perfil_id)
                SELECT u.id, p.id FROM tb_usuario u, tb_perfil p
                WHERE u.email = ? AND p.nome = 'ROLE_ADMIN'
                """, ADMIN_EMAIL);
        categoriaId = jdbc.queryForObject(
                "SELECT id FROM tb_categoria WHERE nome = 'Bebidas'", Long.class);
    }

    @Test
    void deveCobrirContratoDeCrudBuscaEInativacaoDeProduto() throws Exception {
        MvcResult criado = mvc.perform(post("/api/v1/produtos")
                .with(user(ADMIN_EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON)
                .content("""
                        {"codigoBarras":"7890000000001","nome":"Suco de laranja",
                         "preco":12.50,"categoriaId":%d}
                        """.formatted(categoriaId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigoBarras").value(CODIGO))
                .andExpect(jsonPath("$.categoria.nome").value("Bebidas"))
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.usuarioCriacaoId").isNotEmpty())
                .andReturn();
        Number id = JsonPath.read(criado.getResponse().getContentAsString(), "$.id");

        mvc.perform(get("/api/v1/produtos").with(user(ADMIN_EMAIL).roles("ADMIN"))
                .param("filtro", "laranja"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/produtos/{id}", id.longValue())
                .with(user(ADMIN_EMAIL).roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.preco").value(12.50));
        mvc.perform(get("/api/v1/produtos/codigo-barras/{codigo}", CODIGO)
                .with(user(ADMIN_EMAIL).roles("ADMIN")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/produtos/codigo-barras").with(user(ADMIN_EMAIL).roles("ADMIN"))
                .param("codigo", CODIGO))
                .andExpect(status().isOk());

        mvc.perform(put("/api/v1/produtos/{id}", id.longValue())
                .with(user(ADMIN_EMAIL).roles("ADMIN"))
                .contentType(APPLICATION_JSON)
                .content("""
                        {"codigoBarras":"7890000000001","nome":"Suco atualizado",
                         "preco":13.75,"categoriaId":%d}
                        """.formatted(categoriaId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Suco atualizado"))
                .andExpect(jsonPath("$.preco").value(13.75));

        mvc.perform(delete("/api/v1/produtos/{id}", id.longValue())
                .with(user(ADMIN_EMAIL).roles("ADMIN")))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/produtos/codigo-barras/{codigo}", CODIGO)
                .with(user(ADMIN_EMAIL).roles("ADMIN")))
                .andExpect(status().isNotFound());
    }

    @Test
    void deveListarCategoriasEProtegerRotasDeProduto() throws Exception {
        mvc.perform(get("/api/v1/categorias").with(user(ADMIN_EMAIL).roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.nome == 'Bebidas')]").isNotEmpty());
        mvc.perform(get("/api/v1/produtos").with(user("caixa").roles("CAIXA")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/categorias"))
                .andExpect(status().isUnauthorized());
    }
}
