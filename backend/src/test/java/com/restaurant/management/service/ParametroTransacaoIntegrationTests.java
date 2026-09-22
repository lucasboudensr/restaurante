package com.restaurant.management.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.restaurant.management.dto.PrecoKgRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class ParametroTransacaoIntegrationTests {
    private static final String EMAIL = "admin.transacao@example.invalid";
    @Autowired ParametroService service;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlatformTransactionManager transactionManager;
    @Autowired PasswordEncoder encoder;
    private Map<String, Object> original;
    private Long usuarioId;

    @BeforeEach
    void prepararDadosNoBancoIsoladoDeTestes() {
        original = jdbc.queryForMap("SELECT * FROM tb_parametro_sistema WHERE chave = 'PRECO_KG_REFEICAO'");
        usuarioId = jdbc.queryForObject("""
                INSERT INTO tb_usuario (nome, email, senha) VALUES (?, ?, ?) RETURNING id
                """, Long.class, "Admin Transacao", EMAIL, encoder.encode("Senha-Teste@123"));
        jdbc.update("""
                INSERT INTO tb_usuario_perfil (usuario_id, perfil_id)
                SELECT ?, id FROM tb_perfil WHERE nome = 'ROLE_ADMIN'
                """, usuarioId);
    }

    @AfterEach
    void restaurarSomenteDadosDoTeste() {
        SecurityContextHolder.clearContext();
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            jdbc.update("""
                    UPDATE tb_parametro_sistema SET valor = ?, data_atualizacao = ?, usuario_atualizacao_id = ?
                    WHERE id = ?
                    """, original.get("valor"), original.get("data_atualizacao"),
                    original.get("usuario_atualizacao_id"), original.get("id"));
            jdbc.update("DELETE FROM tb_historico_preco_kg WHERE usuario_id = ?", usuarioId);
            jdbc.update("DELETE FROM tb_usuario_perfil WHERE usuario_id = ?", usuarioId);
            jdbc.update("DELETE FROM tb_usuario WHERE id = ?", usuarioId);
        });
    }

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void deveSerializarAlteracoesConcorrentesESuprimirRepeticao(boolean repetirValor) throws Exception {
        BigDecimal anterior = (BigDecimal) original.get("valor");
        BigDecimal primeiro = anterior.add(BigDecimal.ONE);
        BigDecimal segundo = repetirValor ? primeiro : primeiro.add(BigDecimal.ONE);
        CountDownLatch primeiraAlteracao = new CountDownLatch(1);
        CountDownLatch liberarCommit = new CountDownLatch(1);
        CountDownLatch segundaIniciada = new CountDownLatch(1);

        try (var executor = Executors.newFixedThreadPool(2)) {
            var primeira = executor.submit(() -> {
                autenticar();
                try {
                    new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                        service.atualizarPrecoKg(new PrecoKgRequest(primeiro));
                        primeiraAlteracao.countDown();
                        aguardar(liberarCommit);
                    });
                } finally {
                    SecurityContextHolder.clearContext();
                }
            });
            try {
                assertThat(primeiraAlteracao.await(10, TimeUnit.SECONDS)).isTrue();
                var segunda = executor.submit(() -> {
                    autenticar();
                    try {
                        segundaIniciada.countDown();
                        service.atualizarPrecoKg(new PrecoKgRequest(segundo));
                    } finally {
                        SecurityContextHolder.clearContext();
                    }
                });
                assertThat(segundaIniciada.await(10, TimeUnit.SECONDS)).isTrue();
                // O primeiro escritor ainda mantem a transacao aberta.
                assertThatThrownBy(() -> segunda.get(300, TimeUnit.MILLISECONDS))
                        .isInstanceOf(java.util.concurrent.TimeoutException.class);
                liberarCommit.countDown();
                primeira.get(10, TimeUnit.SECONDS);
                segunda.get(10, TimeUnit.SECONDS);
            } finally {
                liberarCommit.countDown();
            }
        }

        var historicos = jdbc.queryForList(
                "SELECT * FROM tb_historico_preco_kg WHERE usuario_id = ? ORDER BY id", usuarioId);
        assertThat(historicos).hasSize(repetirValor ? 1 : 2);
        assertThat((BigDecimal) historicos.getFirst().get("valor_anterior")).isEqualByComparingTo(anterior);
        assertThat((BigDecimal) historicos.getFirst().get("novo_valor")).isEqualByComparingTo(primeiro);
        if (!repetirValor) {
            assertThat((BigDecimal) historicos.get(1).get("valor_anterior")).isEqualByComparingTo(primeiro);
            assertThat((BigDecimal) historicos.get(1).get("novo_valor")).isEqualByComparingTo(segundo);
        }
        assertThat(jdbc.queryForObject("SELECT valor FROM tb_parametro_sistema WHERE id = ?", BigDecimal.class,
                original.get("id"))).isEqualByComparingTo(segundo);
    }

    @Test
    void deveReverterPrecoAuditoriaEHistoricoJuntosQuandoTransacaoFalha() {
        autenticar();
        assertThatThrownBy(() -> new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            service.atualizarPrecoKg(new PrecoKgRequest(((BigDecimal) original.get("valor")).add(BigDecimal.ONE)));
            throw new IllegalStateException("Falha simulada");
        })).isInstanceOf(IllegalStateException.class).hasMessage("Falha simulada");

        assertThat(jdbc.queryForMap("SELECT * FROM tb_parametro_sistema WHERE id = ?", original.get("id")))
                .isEqualTo(original);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM tb_historico_preco_kg WHERE usuario_id = ?",
                Long.class, usuarioId)).isZero();
    }

    private void autenticar() {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(EMAIL, null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        SecurityContextHolder.setContext(context);
    }

    private static void aguardar(CountDownLatch latch) {
        try {
            if (!latch.await(10, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Tempo de espera excedido");
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(exception);
        }
    }
}
