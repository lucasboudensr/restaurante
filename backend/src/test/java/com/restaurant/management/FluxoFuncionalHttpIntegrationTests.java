package com.restaurant.management;

import static org.junit.jupiter.api.Assertions.*;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class FluxoFuncionalHttpIntegrationTests {
    @LocalServerPort int porta;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired ObjectMapper json;
    @Autowired PlatformTransactionManager transacoes;
    final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    final String marcador = "http-check-" + UUID.randomUUID();
    final String senhaTeste = "Validacao-Local@123";
    final UUID pesagem = UUID.randomUUID();

    JsonNode requisicao(String metodo, String caminho, String token, Object corpo, int esperado) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + "/api/v1" + caminho))
            .timeout(Duration.ofSeconds(20));
        if (token != null) builder.header("Authorization", "Bearer " + token);
        if (corpo != null) builder.header("Content-Type", "application/json");
        builder.method(metodo, corpo == null ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo)));
        var resposta = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(esperado, resposta.statusCode(), metodo + " " + caminho);
        return json.readTree(resposta.body().isBlank() ? "{}" : resposta.body());
    }
    String login(String email) throws Exception {
        var resposta = requisicao("POST", "/auth/login", null, Map.of("email", email, "senha", senhaTeste), 200);
        assertFalse(resposta.has("senha"));
        return resposta.get("token").asText();
    }
    JsonNode criarUsuario(String token, String perfil) throws Exception {
        return requisicao("POST", "/usuarios", token, Map.of("nome", "Validação HTTP " + perfil,
            "email", marcador + "-" + perfil + "@example.invalid", "senha", senhaTeste, "perfis", List.of(perfil)), 201);
    }

    @Test void percorreFuncionalidadesImplementadasComJwtRealEPostgres() throws Exception {
        try (var conexao = Objects.requireNonNull(jdbc.getDataSource()).getConnection()) {
            assertTrue(conexao.getMetaData().getURL().contains("restaurant_test"),
                "A validação deve usar exclusivamente o banco de testes");
        }
        var parametroOriginal = jdbc.queryForMap("SELECT * FROM tb_parametro_sistema WHERE chave='PRECO_KG_REFEICAO'");
        var comandaOriginal = jdbc.queryForMap("SELECT * FROM tb_comanda WHERE numero=73");
        String emailAdmin = marcador + "-admin@example.invalid";
        try {
            new TransactionTemplate(transacoes).executeWithoutResult(tx -> {
                Long adminId = jdbc.queryForObject("INSERT INTO tb_usuario(nome,email,senha,ativo) VALUES (?,?,?,true) RETURNING id",
                    Long.class, "Administrador HTTP", emailAdmin, encoder.encode(senhaTeste));
                jdbc.update("INSERT INTO tb_usuario_perfil(usuario_id,perfil_id) SELECT ?,id FROM tb_perfil WHERE nome='ROLE_ADMIN'", adminId);
                jdbc.update("UPDATE tb_comanda SET status='LIVRE' WHERE numero=73");
            });
            assertEquals("ok", requisicao("GET", "/health", null, null, 200).get("status").asText());
            requisicao("GET", "/comandas", null, null, 401);
            requisicao("POST", "/auth/login", null, Map.of("email", emailAdmin, "senha", "senha-incorreta"), 401);
            String admin = login(emailAdmin);
            assertEquals(emailAdmin, requisicao("GET", "/auth/me", admin, null, 200).get("email").asText());
            var gerente = criarUsuario(admin, "ROLE_GERENTE");
            var caixa = criarUsuario(admin, "ROLE_CAIXA");
            var balanca = criarUsuario(admin, "ROLE_BALANCA");
            String tokenGerente = login(gerente.get("email").asText());
            String tokenCaixa = login(caixa.get("email").asText());
            String tokenBalanca = login(balanca.get("email").asText());
            requisicao("GET", "/usuarios", tokenGerente, null, 403);
            requisicao("GET", "/estoque", tokenCaixa, null, 403);
            requisicao("GET", "/parametros/preco-kg", tokenBalanca, null, 403);

            var editado = requisicao("PUT", "/usuarios/" + caixa.get("id").asLong(), admin,
                Map.of("nome", "Caixa atualizado", "email", caixa.get("email").asText(),
                    "perfis", List.of("ROLE_CAIXA"), "versao", caixa.get("versao").asLong()), 200);
            assertEquals("Caixa atualizado", editado.get("nome").asText());
            assertFalse(editado.has("senha"));
            requisicao("PATCH", "/usuarios/" + caixa.get("id").asLong() + "/ativo", admin,
                Map.of("ativo", false, "versao", editado.get("versao").asLong()), 200);
            requisicao("GET", "/auth/me", tokenCaixa, null, 401);
            requisicao("POST", "/auth/login", null, Map.of("email", caixa.get("email").asText(), "senha", senhaTeste), 401);

            requisicao("PUT", "/parametros/preco-kg", admin, Map.of("valor", new BigDecimal("60.00")), 200);
            var categorias = requisicao("GET", "/categorias", tokenGerente, null, 200);
            var dadosProduto = Map.of("codigoBarras", marcador, "nome", "Produto validação HTTP",
                "preco", new BigDecimal("5.50"), "categoriaId", categorias.get(0).get("id").asLong());
            var produto = requisicao("POST", "/produtos", tokenGerente, dadosProduto, 201);
            long produtoId = produto.get("id").asLong();
            assertEquals(produtoId, requisicao("GET", "/produtos/codigo-barras/" + marcador, tokenGerente, null, 200).get("id").asLong());
            requisicao("PUT", "/produtos/" + produtoId, tokenGerente, dadosProduto, 200);
            requisicao("PUT", "/estoque/" + produtoId + "/minimo", tokenGerente, Map.of("estoqueMinimo", 5), 200);
            var entrada = Map.of("chave", UUID.randomUUID(), "tipo", "ENTRADA", "quantidade", 10, "justificativa", "Validação HTTP");
            var movimento = requisicao("POST", "/estoque/" + produtoId + "/movimentacoes", tokenGerente, entrada, 200);
            assertEquals(10, movimento.get("saldoPosterior").asInt());
            assertEquals(movimento, requisicao("POST", "/estoque/" + produtoId + "/movimentacoes", tokenGerente, entrada, 200));
            requisicao("POST", "/estoque/" + produtoId + "/movimentacoes", tokenGerente,
                Map.of("chave", UUID.randomUUID(), "tipo", "SAIDA", "quantidade", 11, "justificativa", "Validação HTTP"), 409);
            assertEquals(1, requisicao("GET", "/estoque/" + produtoId + "/extrato", tokenGerente, null, 200).get("totalElements").asInt());
            requisicao("POST", "/estoque/" + produtoId + "/movimentacoes", tokenGerente,
                Map.of("chave", UUID.randomUUID(), "tipo", "AJUSTE_SAIDA", "quantidade", 7, "justificativa", "Contagem de validação"), 200);
            assertTrue(requisicao("GET", "/estoque?filtro=" + marcador + "&baixo=true", tokenGerente, null, 200)
                .get("content").get(0).get("baixoEstoque").asBoolean());
            requisicao("DELETE", "/produtos/" + produtoId, tokenGerente, null, 204);
            requisicao("GET", "/produtos/codigo-barras/" + marcador, tokenGerente, null, 404);

            assertEquals(100, requisicao("GET", "/comandas", tokenBalanca, null, 200).size());
            String caminhoComanda = "/comandas/" + comandaOriginal.get("id");
            var comanda = requisicao("GET", caminhoComanda, admin, null, 200);
            var bloqueada = requisicao("PATCH", caminhoComanda + "/bloquear", admin,
                Map.of("versao", comanda.get("versao").asLong()), 200);
            requisicao("POST", "/comandas/73/itens/peso", tokenBalanca,
                Map.of("pesoEmGramas", 500, "chaveIdempotencia", pesagem), 409);
            requisicao("PATCH", caminhoComanda + "/desbloquear", admin,
                Map.of("versao", bloqueada.get("versao").asLong()), 200);
            requisicao("POST", "/comandas/73/itens/peso", tokenBalanca,
                Map.of("pesoEmGramas", 0, "chaveIdempotencia", UUID.randomUUID()), 400);
            var corpoPeso = Map.of("pesoEmGramas", 500, "chaveIdempotencia", pesagem);
            var item = requisicao("POST", "/comandas/73/itens/peso", tokenBalanca, corpoPeso, 201);
            assertEquals("30.00", item.get("valor").asText());
            assertEquals("EM_USO", requisicao("GET", caminhoComanda, tokenBalanca, null, 200).get("status").asText());
            requisicao("PUT", "/parametros/preco-kg", admin, Map.of("valor", new BigDecimal("70.00")), 200);
            assertEquals(item, requisicao("POST", "/comandas/73/itens/peso", tokenBalanca, corpoPeso, 201));
            assertEquals("70.00", requisicao("GET", "/comandas/pesagem/preco-kg", tokenBalanca, null, 200).get("precoKg").asText());
        } finally {
            new TransactionTemplate(transacoes).executeWithoutResult(tx -> {
                jdbc.update("DELETE FROM tb_item_comanda WHERE chave_idempotencia=?", pesagem);
                jdbc.update("UPDATE tb_comanda SET status=?,versao=?,data_atualizacao=? WHERE numero=73",
                    comandaOriginal.get("status"), comandaOriginal.get("versao"), comandaOriginal.get("data_atualizacao"));
                jdbc.update("UPDATE tb_parametro_sistema SET valor=?,data_atualizacao=?,usuario_atualizacao_id=? WHERE chave='PRECO_KG_REFEICAO'",
                    parametroOriginal.get("valor"), parametroOriginal.get("data_atualizacao"), parametroOriginal.get("usuario_atualizacao_id"));
                jdbc.update("DELETE FROM tb_movimentacao_estoque WHERE produto_id IN (SELECT id FROM tb_produto WHERE codigo_barras=?)", marcador);
                jdbc.update("DELETE FROM tb_produto WHERE codigo_barras=?", marcador);
                jdbc.update("DELETE FROM tb_historico_preco_kg WHERE usuario_id IN (SELECT id FROM tb_usuario WHERE email LIKE ?)", marcador + "%");
                jdbc.update("DELETE FROM tb_usuario_perfil WHERE usuario_id IN (SELECT id FROM tb_usuario WHERE email LIKE ?)", marcador + "%");
                jdbc.update("DELETE FROM tb_usuario WHERE email LIKE ?", marcador + "%");
            });
        }
    }
}
