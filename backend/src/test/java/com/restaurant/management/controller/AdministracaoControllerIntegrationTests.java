package com.restaurant.management.controller;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.restaurant.management.repository.UsuarioRepository;
import com.restaurant.management.security.JwtTokenProvider;
import com.restaurant.management.service.ParametroService;
import com.restaurant.management.service.UsuarioService;
import com.restaurant.management.dto.PrecoKgRequest;
import jakarta.persistence.EntityManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Import(AdministracaoControllerIntegrationTests.RelogioTeste.class)
class AdministracaoControllerIntegrationTests {
    private static final String EMAIL = "admin.backend@example.invalid";
    private static final String SENHA = "Senha-Teste@123";
    private static final Instant AGORA = Instant.parse("2026-09-01T12:00:00Z");
    private static final String CADASTRO = """
            {"nome":"Operador Backend", "email":"operador.backend@example.invalid",
             "senha":"Senha-Teste@123", "perfis":["ROLE_CAIXA","ROLE_BALANCA"]}
            """;

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired UsuarioRepository usuarios;
    @Autowired UsuarioService usuarioService;
    @Autowired ParametroService parametroService;
    @Autowired JwtTokenProvider tokens;
    @Autowired EntityManager entityManager;
    private Long adminId;

    @BeforeEach
    void prepararUsuario() {
        adminId = jdbc.queryForObject("""
                INSERT INTO tb_usuario (nome, email, senha) VALUES (?, ?, ?) RETURNING id
                """, Long.class, "Admin Backend", EMAIL, encoder.encode(SENHA));
        jdbc.update("""
                INSERT INTO tb_usuario_perfil (usuario_id, perfil_id)
                SELECT ?, id FROM tb_perfil WHERE nome = 'ROLE_ADMIN'
                """, adminId);
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveCriarConsultarEAtualizarUsuarioComBCryptSemExporSenha() throws Exception {
        String corpo = mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON).content(CADASTRO))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.dataCriacao").isNotEmpty())
                .andExpect(jsonPath("$.perfis.length()").value(2))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist()).andReturn().getResponse().getContentAsString();
        Number id = com.jayway.jsonpath.JsonPath.read(corpo, "$.id");
        String hash = jdbc.queryForObject("SELECT senha FROM tb_usuario WHERE id = ?", String.class, id.longValue());
        assertThat(hash).startsWith("$2");
        assertThat(encoder.matches(SENHA, hash)).isTrue();
        assertThat(corpo).doesNotContain(SENHA, hash);

        mvc.perform(get("/api/v1/usuarios/{id}", id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Operador Backend"));
        String atualizacao = """
                {"nome":"Operador Atualizado", "email":"OPERADOR.BACKEND@example.invalid", "perfis":["ROLE_GERENTE"]}
                """;
        mvc.perform(put("/api/v1/usuarios/{id}", id).contentType(MediaType.APPLICATION_JSON).content(atualizacao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("operador.backend@example.invalid"))
                .andExpect(jsonPath("$.perfis[0]").value("ROLE_GERENTE"));
        assertThat(jdbc.queryForObject("SELECT senha FROM tb_usuario WHERE id = ?", String.class, id.longValue()))
                .isEqualTo(hash);
        mvc.perform(put("/api/v1/usuarios/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(atualizacao.replace("\"nome\":", "\"senha\":\"Nova-Senha@456\",\"nome\":")))
                .andExpect(status().isOk());
        String novoHash = jdbc.queryForObject("SELECT senha FROM tb_usuario WHERE id = ?", String.class, id.longValue());
        assertThat(encoder.matches("Nova-Senha@456", novoHash)).isTrue();
        assertThat(encoder.matches(SENHA, novoHash)).isFalse();
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void devePaginarEFiltrarNomeOuEmailSemInterpretarCuringas() throws Exception {
        mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON).content(CADASTRO))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/usuarios").param("filtro", "BACKEND").param("size", "1").param("page", "0"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2)).andExpect(jsonPath("$.content[0].id").value(adminId));
        mvc.perform(get("/api/v1/usuarios").param("filtro", "backend").param("size", "1").param("page", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].nome").value("Operador Backend"));
        mvc.perform(get("/api/v1/usuarios").param("filtro", "OPERADOR.BACKEND@"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/usuarios").param("filtro", "%"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/usuarios").param("page", "999"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content").isEmpty());
    }

    @Test
    void deveInativarLogicamenteInvalidarTokenEPermitirReativacao() throws Exception {
        String token = tokens.gerarToken(usuarios.findById(adminId).orElseThrow());
        mvc.perform(delete("/api/v1/usuarios/{id}", adminId).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
        entityManager.clear();
        assertThat(jdbc.queryForObject("SELECT ativo FROM tb_usuario WHERE id = ?", Boolean.class, adminId)).isFalse();
        mvc.perform(get("/api/v1/usuarios").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(patch("/api/v1/usuarios/{id}/ativo", adminId).with(user("outro-admin").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveRejeitarEmailDuplicadoSemDiferenciarMaiusculas() throws Exception {
        mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(CADASTRO.replace("operador.backend@example.invalid", EMAIL.toUpperCase(java.util.Locale.ROOT))))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.mensagem").exists());
    }

    @Test
    void bancoDeveGarantirUnicidadeDeEmailMesmoSemValidacaoDoService() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO tb_usuario (nome, email, senha)
                SELECT nome, UPPER(email), senha FROM tb_usuario WHERE id = ?
                """, adminId))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class)
                .rootCause().hasMessageContaining("uk_usuario_email_ignore_case");
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveRetornar404ParaUsuarioInexistente() throws Exception {
        mvc.perform(get("/api/v1/usuarios/9223372036854775807"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.status").value(404));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{", "null",
            "{\"nome\":\"\",\"email\":\"invalido\",\"senha\":\"x\",\"perfis\":[]}",
            "{\"nome\":\"Teste\",\"email\":\"teste@example.invalid\",\"senha\":\"Senha-Teste@123\",\"perfis\":[\"ROLE_ROOT\"]}"})
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveValidarCadastroSemExporEntrada(String corpo) throws Exception {
        mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.mensagem").value("Dados de entrada inválidos"))
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveRejeitarSenhaAcimaDe72BytesEPaginacaoInvalida() throws Exception {
        mvc.perform(post("/api/v1/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(CADASTRO.replace(SENHA, "á".repeat(37))))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/usuarios").param("size", "101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/usuarios").param("page", "-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/usuarios/abc")).andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveAlterarPrecoComHistoricoAuditoriaEResponsavelAutenticadoSemDuplicarRepeticao() throws Exception {
        BigDecimal anterior = jdbc.queryForObject("SELECT valor FROM tb_parametro_sistema WHERE chave = 'PRECO_KG_REFEICAO'",
                BigDecimal.class);
        Long quantidade = jdbc.queryForObject("SELECT COUNT(*) FROM tb_historico_preco_kg", Long.class);
        mvc.perform(get("/api/v1/parametros/preco-kg")).andExpect(status().isOk());
        mvc.perform(put("/api/v1/parametros/preco-kg").contentType(MediaType.APPLICATION_JSON).content("{\"valor\":64.90}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.valor").value(64.90))
                .andExpect(jsonPath("$.usuarioAtualizacaoId").value(adminId))
                .andExpect(jsonPath("$.dataAtualizacao").value(AGORA.toString()));
        var historico = jdbc.queryForMap("SELECT * FROM tb_historico_preco_kg WHERE usuario_id = ?", adminId);
        assertThat((BigDecimal) historico.get("valor_anterior")).isEqualByComparingTo(anterior);
        assertThat((BigDecimal) historico.get("novo_valor")).isEqualByComparingTo("64.90");
        assertThat(((java.sql.Timestamp) historico.get("data_alteracao")).toInstant()).isEqualTo(AGORA);
        mvc.perform(put("/api/v1/parametros/preco-kg").contentType(MediaType.APPLICATION_JSON).content("{\"valor\":64.9}"))
                .andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM tb_historico_preco_kg", Long.class)).isEqualTo(quantidade + 1);
        assertThat(jdbc.queryForObject("SELECT valor FROM tb_parametro_sistema WHERE chave = 'PRECO_KG_REFEICAO'",
                BigDecimal.class)).isEqualByComparingTo("64.90");
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"valor\":null}", "{\"valor\":0}", "{\"valor\":-1}",
            "{\"valor\":1.001}", "{\"valor\":100000000}", "{\"valor\":\"NaN\"}"})
    @WithMockUser(username = EMAIL, roles = "ADMIN")
    void deveRejeitarPrecoInvalidoSemAlterarBanco(String corpo) throws Exception {
        BigDecimal anterior = parametroService.buscarPrecoKg().valor();
        Long quantidade = jdbc.queryForObject("SELECT COUNT(*) FROM tb_historico_preco_kg", Long.class);
        mvc.perform(put("/api/v1/parametros/preco-kg").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT valor FROM tb_parametro_sistema WHERE chave = 'PRECO_KG_REFEICAO'",
                BigDecimal.class)).isEqualByComparingTo(anterior);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM tb_historico_preco_kg", Long.class)).isEqualTo(quantidade);
    }

    @ParameterizedTest
    @MethodSource("rotasProtegidas")
    void deveExigirAutenticacaoEmTodasAsRotas(String metodo, String caminho, String corpo) throws Exception {
        mvc.perform(request(HttpMethod.valueOf(metodo), caminho).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @MethodSource("rotasEPerfis")
    void deveNegarTodosOsPerfisNaoAdministrativos(String metodo, String caminho, String corpo, String perfil) throws Exception {
        mvc.perform(request(HttpMethod.valueOf(metodo), caminho).with(user("operador").roles(perfil))
                .contentType(MediaType.APPLICATION_JSON).content(corpo)).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "CAIXA")
    void deveProtegerServicesMesmoSemController() {
        assertThatThrownBy(() -> usuarioService.listar("", 0, 20))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
        assertThatThrownBy(() -> parametroService.atualizarPrecoKg(new PrecoKgRequest(new BigDecimal("65.90"))))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }

    @Test
    void deveRegistrarResponsavelDoJwtSemAceitarIdDoCorpo() throws Exception {
        String token = tokens.gerarToken(usuarios.findById(adminId).orElseThrow());
        mvc.perform(put("/api/v1/parametros/preco-kg").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"valor\":66.90,\"usuarioId\":-1}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.usuarioAtualizacaoId").value(adminId));
        assertThat(jdbc.queryForObject("SELECT usuario_id FROM tb_historico_preco_kg WHERE usuario_id = ?",
                Long.class, adminId)).isEqualTo(adminId);
    }

    @Test
    void tokenAntigoNaoDeveAutenticarOutraContaQueReutilizeEmail() throws Exception {
        String token = tokens.gerarToken(usuarios.findById(adminId).orElseThrow());
        mvc.perform(put("/api/v1/usuarios/{id}", adminId).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"nome":"Admin Renomeado","email":"renomeado.backend@example.invalid","perfis":["ROLE_ADMIN"]}
                        """))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/usuarios").with(user("outro-admin").roles("ADMIN"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(CADASTRO.replace("operador.backend@example.invalid", EMAIL)))
                .andExpect(status().isCreated());
        entityManager.clear();
        mvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    static Stream<Arguments> rotasProtegidas() {
        return Stream.of(
                Arguments.of("GET", "/api/v1/usuarios", ""),
                Arguments.of("GET", "/api/v1/usuarios/1", ""),
                Arguments.of("POST", "/api/v1/usuarios", CADASTRO),
                Arguments.of("PUT", "/api/v1/usuarios/1", CADASTRO),
                Arguments.of("PATCH", "/api/v1/usuarios/1/ativo", "{\"ativo\":false}"),
                Arguments.of("DELETE", "/api/v1/usuarios/1", ""),
                Arguments.of("GET", "/api/v1/parametros/preco-kg", ""),
                Arguments.of("PUT", "/api/v1/parametros/preco-kg", "{\"valor\":64.90}"));
    }

    static Stream<Arguments> rotasEPerfis() {
        return rotasProtegidas().flatMap(rota -> Stream.of("GERENTE", "CAIXA", "BALANCA")
                .map(perfil -> Arguments.of(rota.get()[0], rota.get()[1], rota.get()[2], perfil)));
    }

    @TestConfiguration
    static class RelogioTeste {
        @Bean
        @Primary
        Clock relogioFixo() {
            return Clock.fixed(AGORA, ZoneOffset.UTC);
        }
    }
}
