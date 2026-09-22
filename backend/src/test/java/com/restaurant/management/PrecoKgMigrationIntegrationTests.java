package com.restaurant.management;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class PrecoKgMigrationIntegrationTests {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void deveInserirPrecoInicialComAuditoriaDoSistema() {
        var parametro = jdbc.queryForMap(
                "SELECT * FROM tb_parametro_sistema WHERE chave = 'PRECO_KG_REFEICAO'");

        assertThat((BigDecimal) parametro.get("valor")).isEqualByComparingTo("59.90");
        assertThat(parametro.get("data_criacao")).isNotNull();
        assertThat(parametro.get("data_atualizacao")).isNotNull();
        assertThat(parametro.get("usuario_criacao_id")).isNull();
        assertThat(parametro.get("usuario_atualizacao_id")).isNull();
    }

    @Test
    void deveRegistrarValoresDataEResponsavel() {
        Long usuarioId = jdbc.queryForObject("""
                INSERT INTO tb_usuario (nome, email, senha)
                VALUES ('Teste migration', 'migration@example.invalid',
                    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy')
                RETURNING id
                """, Long.class);
        var data = OffsetDateTime.parse("2026-01-01T12:00:00Z");
        jdbc.update("""
                INSERT INTO tb_historico_preco_kg
                    (valor_anterior, novo_valor, data_alteracao, usuario_id)
                VALUES (?, ?, ?, ?)
                """, new BigDecimal("59.90"), new BigDecimal("64.90"), data, usuarioId);

        jdbc.query("SELECT * FROM tb_historico_preco_kg WHERE usuario_id = ?", rs -> {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getBigDecimal("valor_anterior")).isEqualByComparingTo("59.90");
            assertThat(rs.getBigDecimal("novo_valor")).isEqualByComparingTo("64.90");
            assertThat(rs.getObject("data_alteracao", OffsetDateTime.class)).isEqualTo(data);
            assertThat(rs.getLong("usuario_id")).isEqualTo(usuarioId);
            assertThat(rs.next()).isFalse();
            return null;
        }, usuarioId);
        assertThatThrownBy(() -> jdbc.update("DELETE FROM tb_usuario WHERE id = ?", usuarioId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "INSERT INTO tb_parametro_sistema (chave, valor) VALUES ('PRECO_KG_REFEICAO', 59.90)",
            "INSERT INTO tb_parametro_sistema (chave, valor) VALUES (' ', 1)",
            "UPDATE tb_parametro_sistema SET valor = 0 WHERE chave = 'PRECO_KG_REFEICAO'",
            "UPDATE tb_parametro_sistema SET valor = -1 WHERE chave = 'PRECO_KG_REFEICAO'",
            "UPDATE tb_parametro_sistema SET valor = 'NaN' WHERE chave = 'PRECO_KG_REFEICAO'",
            "UPDATE tb_parametro_sistema SET valor = NULL WHERE chave = 'PRECO_KG_REFEICAO'",
            "UPDATE tb_parametro_sistema SET usuario_atualizacao_id = -1",
            "UPDATE tb_parametro_sistema SET usuario_criacao_id = -1",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES (59.90, 64.90, NULL)",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES (59.90, 64.90, -1)",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES (0, 64.90, -1)",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES (59.90, -1, -1)",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES ('NaN', 64.90, -1)",
            "INSERT INTO tb_historico_preco_kg (valor_anterior, novo_valor, usuario_id) VALUES (59.90, 'NaN', -1)"
    })
    void deveRejeitarDadosInvalidos(String sql) {
        assertThatThrownBy(() -> jdbc.update(sql)).isInstanceOf(DataIntegrityViolationException.class);
    }
}
