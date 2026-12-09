package com.restaurant.management;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import com.restaurant.management.entity.Perfil;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.security.JwtTokenProvider;
import com.restaurant.management.service.CategoriaService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Usa HTTP real: o MockMvc não executa o despacho de erro do container, onde uma falha comum
 * era convertida em 401 e fazia a interface encerrar uma sessão válida.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ErroHttpIntegrationTests {
    private static final String EMAIL = "erro-http@example.invalid";
    private static final String DETALHE_INTERNO = "detalhe-interno-do-banco";
    @LocalServerPort int porta;
    @Autowired JwtTokenProvider tokens;
    @Autowired ObjectMapper json;
    @MockitoBean UserDetailsService usuarios;
    @MockitoBean CategoriaService categorias;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private String token;

    @BeforeEach void preparar() {
        Perfil perfil = mock(Perfil.class);
        when(perfil.getNome()).thenReturn("ROLE_ADMIN");
        Usuario usuario = Usuario.criarComSenhaCodificada("Erro HTTP", EMAIL, "hash", perfil);
        ReflectionTestUtils.setField(usuario, "id", 1L);
        doReturn(usuario).when(usuarios).loadUserByUsername(EMAIL);
        token = tokens.gerarToken(usuario);
    }

    private HttpResponse<String> enviar(String metodo, String caminho, String tipo, String corpo, boolean autenticado)
            throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + caminho))
                .timeout(Duration.ofSeconds(20)).header("Accept", "application/json");
        if (autenticado) builder.header("Authorization", "Bearer " + token);
        if (tipo != null) builder.header("Content-Type", tipo);
        builder.method(metodo, corpo == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(corpo));
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private void confirmarErro(HttpResponse<String> resposta, int status, String caminho) {
        assertThat(resposta.statusCode()).isEqualTo(status);
        JsonNode erro = json.readTree(resposta.body());
        assertThat(erro.get("status").asInt()).isEqualTo(status);
        assertThat(erro.get("mensagem").asString()).isNotBlank();
        assertThat(erro.get("caminho").asString()).isEqualTo(caminho);
        assertThat(resposta.body()).doesNotContain(DETALHE_INTERNO, "Exception", "trace");
    }

    @Test void rotaInexistenteRetorna404ParaUsuarioAutenticadoE401SemSessao() throws Exception {
        String caminho = "/api/v1/rota-inexistente";
        confirmarErro(enviar("GET", caminho, null, null, true), 404, caminho);
        confirmarErro(enviar("GET", caminho, null, null, false), 401, caminho);
    }

    @Test void metodoNaoSuportadoRetorna405ComMetodosPermitidos() throws Exception {
        var resposta = enviar("DELETE", "/api/v1/categorias", null, null, true);
        confirmarErro(resposta, 405, "/api/v1/categorias");
        assertThat(resposta.headers().firstValue("Allow")).hasValueSatisfying(v -> assertThat(v).contains("GET"));
    }

    @Test void tipoDeConteudoNaoSuportadoRetorna415() throws Exception {
        confirmarErro(enviar("POST", "/api/v1/vendas/finalizar", "text/plain", "x", true),
                415, "/api/v1/vendas/finalizar");
    }

    @Test void falhaInesperadaRetorna500SemDetalhesInternos() throws Exception {
        when(categorias.listar()).thenThrow(new IllegalStateException(DETALHE_INTERNO));
        confirmarErro(enviar("GET", "/api/v1/categorias", null, null, true), 500, "/api/v1/categorias");
    }

    @Test void bancoIndisponivelNaoEhApresentadoComoSessaoOuSenhaInvalida() throws Exception {
        doThrow(new DataAccessResourceFailureException(DETALHE_INTERNO)).when(usuarios).loadUserByUsername(anyString());
        var sessao = enviar("GET", "/api/v1/auth/me", null, null, true);
        assertThat(sessao.statusCode()).isEqualTo(500);
        assertThat(sessao.body()).doesNotContain(DETALHE_INTERNO, "Exception", "trace");
        confirmarErro(enviar("POST", "/api/v1/auth/login", "application/json",
                "{\"email\":\"" + EMAIL + "\",\"senha\":\"Senha-Teste@123\"}", false), 500, "/api/v1/auth/login");
    }

    @Test void acessoDiretoAPaginaDeErroContinuaProtegido() throws Exception {
        assertThat(enviar("GET", "/error", null, null, false).statusCode()).isEqualTo(401);
    }
}
