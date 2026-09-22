package com.restaurant.management.controller;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EstoqueControllerIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    private Long produto;
    private static final String EMAIL="estoque.api@example.invalid";
    @BeforeEach void preparar() {
        jdbc.update("INSERT INTO tb_usuario(nome,email,senha) VALUES (?,?,?)","Operador Estoque",EMAIL,encoder.encode("Senha-Teste@123"));
        produto=jdbc.queryForObject("""
            INSERT INTO tb_produto(codigo_barras,nome,preco,categoria_id)
            SELECT 'estoque-api','Estoque API',10,id FROM tb_categoria WHERE nome='Bebidas' RETURNING id
            """,Long.class);
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GERENTE"})
    void devePermitirFluxoCompleto(String perfil) throws Exception {
        var auth=user(EMAIL).roles(perfil);
        mvc.perform(put("/api/v1/estoque/{id}/minimo",produto).with(auth).contentType(APPLICATION_JSON)
            .content("{\"estoqueMinimo\":5}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.baixoEstoque").value(true));
        String corpo="""
            {"chave":"%s","tipo":"ENTRADA","quantidade":3,"justificativa":"Recebimento"}
            """.formatted(UUID.randomUUID());
        mvc.perform(post("/api/v1/estoque/{id}/movimentacoes",produto).with(auth).contentType(APPLICATION_JSON).content(corpo))
            .andExpect(status().isOk()).andExpect(jsonPath("$.saldoPosterior").value(3)).andExpect(jsonPath("$.responsavel").value("Operador Estoque"));
        mvc.perform(get("/api/v1/estoque").with(auth).param("filtro","estoque-api").param("baixo","true"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].saldo").value(3));
        mvc.perform(get("/api/v1/estoque/{id}/extrato",produto).with(auth))
            .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].tipo").value("ENTRADA"));
        mvc.perform(post("/api/v1/estoque/{id}/movimentacoes",produto).with(auth).contentType(APPLICATION_JSON)
            .content(corpo.replace("ENTRADA","SAIDA").replace("3,","4,").replaceFirst("[0-9a-f]{8}-[0-9a-f-]{27}",UUID.randomUUID().toString())))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").value("Saldo insuficiente para esta saída."));
    }
    @ParameterizedTest @ValueSource(strings={"CAIXA","BALANCA"})
    void deveNegarTodasAsRotasParaOutrosPerfis(String perfil) throws Exception {
        var auth=user(EMAIL).roles(perfil);
        mvc.perform(get("/api/v1/estoque").with(auth)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/estoque/{id}/extrato",produto).with(auth)).andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/estoque/{id}/minimo",produto).with(auth).contentType(APPLICATION_JSON).content("{\"estoqueMinimo\":1}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/estoque/{id}/movimentacoes",produto).with(auth).contentType(APPLICATION_JSON)
            .content("""
                {"chave":"%s","tipo":"ENTRADA","quantidade":1,"justificativa":""}
                """.formatted(UUID.randomUUID()))).andExpect(status().isForbidden());
    }
    @Test void deveValidarEntradaEAutenticacao() throws Exception {
        mvc.perform(get("/api/v1/estoque")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/estoque").with(user(EMAIL).roles("ADMIN")).param("size","101"))
            .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/estoque/{id}/movimentacoes",produto).with(user(EMAIL).roles("ADMIN"))
            .contentType(APPLICATION_JSON).content("""
                {"chave":"%s","tipo":"ENTRADA","quantidade":0,"justificativa":""}
                """.formatted(UUID.randomUUID()))).andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/estoque/{id}/minimo",produto).with(user(EMAIL).roles("ADMIN"))
            .contentType(APPLICATION_JSON).content("{\"estoqueMinimo\":-1}")).andExpect(status().isBadRequest());
    }
}
