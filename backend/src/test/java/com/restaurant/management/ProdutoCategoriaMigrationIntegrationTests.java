package com.restaurant.management;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class ProdutoCategoriaMigrationIntegrationTests {
    @Autowired
    private JdbcTemplate jdbc;

    private Long categoriaId;
    private Long produtoId;

    @BeforeEach
    void criarDadosIsoladosDaMigration() {
        categoriaId = jdbc.queryForObject(
                "INSERT INTO tb_categoria (nome) VALUES ('Categoria migration') RETURNING id", Long.class);
        produtoId = jdbc.queryForObject("""
                INSERT INTO tb_produto (codigo_barras, nome, preco, categoria_id)
                VALUES ('0012345678905', 'Produto migration', 12.90, ?) RETURNING id
                """, Long.class, categoriaId);
    }

    @Test
    void deveInserirQuatroCategoriasPadraoAtivasComAuditoriaDoSistema() {
        var categorias = jdbc.queryForList("""
                SELECT * FROM tb_categoria WHERE nome IN ('Bebidas', 'Sobremesas', 'Cafés', 'Outros')
                """);
        assertThat(categorias).extracting(categoria -> categoria.get("nome"))
                .containsExactlyInAnyOrder("Bebidas", "Sobremesas", "Cafés", "Outros");
        for (var categoria : categorias) {
            assertThat(categoria.get("ativo")).isEqualTo(true);
            assertThat(categoria.get("data_criacao")).isNotNull();
            assertThat(categoria.get("data_atualizacao")).isNotNull();
            assertThat(categoria.get("usuario_criacao_id")).isNull();
            assertThat(categoria.get("usuario_atualizacao_id")).isNull();
        }
    }

    @Test
    void devePreservarZerosDoCodigoPrecoExatoCategoriaEStatusInicial() {
        var produto = jdbc.queryForMap("SELECT * FROM tb_produto WHERE id = ?", produtoId);
        assertThat(produto.get("codigo_barras")).isEqualTo("0012345678905");
        assertThat((BigDecimal) produto.get("preco")).isEqualByComparingTo("12.90");
        assertThat(produto.get("categoria_id")).isEqualTo(categoriaId);
        assertThat(produto.get("ativo")).isEqualTo(true);
        assertThat(produto.get("data_criacao")).isNotNull();
        assertThat(produto.get("data_atualizacao")).isNotNull();

        jdbc.update("UPDATE tb_produto SET ativo = FALSE WHERE id = ?", produtoId);
        jdbc.update("UPDATE tb_categoria SET ativo = FALSE WHERE id = ?", categoriaId);
        assertThat(jdbc.queryForObject("SELECT ativo FROM tb_produto WHERE id = ?", Boolean.class, produtoId)).isFalse();
        assertThat(jdbc.queryForObject("SELECT categoria_id FROM tb_produto WHERE id = ?", Long.class, produtoId))
                .isEqualTo(categoriaId);
        assertThat(jdbc.queryForObject("SELECT ativo FROM tb_categoria WHERE id = ?", Boolean.class, categoriaId)).isFalse();
    }

    @Test
    void deveRegistrarUsuarioEInstanteDaAuditoriaNasDuasTabelas() {
        Long usuarioId = jdbc.queryForObject("""
                INSERT INTO tb_usuario (nome, email, senha)
                VALUES ('Auditor migration', 'auditor.produto@example.invalid',
                    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy') RETURNING id
                """, Long.class);
        var instante = OffsetDateTime.parse("2026-09-01T12:00:00Z");
        for (String tabela : new String[] {"tb_categoria", "tb_produto"}) {
            Long id = tabela.equals("tb_categoria") ? categoriaId : produtoId;
            jdbc.update("UPDATE " + tabela + " SET usuario_criacao_id = ?, usuario_atualizacao_id = ?, data_atualizacao = ? WHERE id = ?",
                    usuarioId, usuarioId, instante, id);
            jdbc.query("SELECT * FROM " + tabela + " WHERE id = ?", rs -> {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getLong("usuario_criacao_id")).isEqualTo(usuarioId);
                assertThat(rs.getLong("usuario_atualizacao_id")).isEqualTo(usuarioId);
                assertThat(rs.getObject("data_atualizacao", OffsetDateTime.class)).isEqualTo(instante);
                return null;
            }, id);
        }
        assertThatThrownBy(() -> jdbc.update("DELETE FROM tb_usuario WHERE id = ?", usuarioId))
                .isInstanceOf(DataAccessException.class)
                .rootCause().isInstanceOfSatisfying(SQLException.class,
                        causa -> assertThat(causa.getSQLState()).isEqualTo("23503"));
    }

    @Test
    void deveImpedirRemocaoDeCategoriaReferenciadaPorProduto() {
        assertThatThrownBy(() -> jdbc.update("DELETE FROM tb_categoria WHERE id = ?", categoriaId))
                .isInstanceOf(DataAccessException.class)
                .rootCause().hasMessageContaining("fk_produto_categoria");
    }

    @Test
    void deveImpedirCodigoDeBarrasDuplicadoMesmoEmProdutoInativo() {
        jdbc.update("UPDATE tb_produto SET ativo = FALSE WHERE id = ?", produtoId);
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO tb_produto (codigo_barras, nome, preco, categoria_id)
                VALUES ('0012345678905', 'Outro produto', 10.00, ?)
                """, categoriaId))
                .isInstanceOf(DataAccessException.class)
                .rootCause().isInstanceOfSatisfying(SQLException.class,
                        causa -> assertThat(causa.getSQLState()).isEqualTo("23505"));
    }

    @ParameterizedTest
    @MethodSource("alteracoesInvalidas")
    void deveGarantirIntegridadeNoPostgres(String tabela, String atribuicao, String estado, String restricao) {
        Long id = tabela.equals("tb_categoria") ? categoriaId : produtoId;
        assertThatThrownBy(() -> jdbc.update("UPDATE " + tabela + " SET " + atribuicao + " WHERE id = ?", id))
                .isInstanceOf(DataAccessException.class)
                .rootCause().isInstanceOfSatisfying(SQLException.class, causa -> {
                    assertThat(causa.getSQLState()).isEqualTo(estado);
                    assertThat(causa.getMessage()).contains(restricao);
                });
    }

    static Stream<Arguments> alteracoesInvalidas() {
        return Stream.of(
                Arguments.of("tb_categoria", "nome = ' '", "23514", "ck_categoria_nome"),
                Arguments.of("tb_categoria", "nome = NULL", "23502", "nome"),
                Arguments.of("tb_categoria", "nome = ' bebidas '", "23505", "uk_categoria_nome_ignore_case"),
                Arguments.of("tb_categoria", "ativo = NULL", "23502", "ativo"),
                Arguments.of("tb_categoria", "data_criacao = NULL", "23502", "data_criacao"),
                Arguments.of("tb_categoria", "data_atualizacao = NULL", "23502", "data_atualizacao"),
                Arguments.of("tb_categoria", "usuario_criacao_id = -1", "23503", "fk_categoria_usuario_criacao"),
                Arguments.of("tb_categoria", "usuario_atualizacao_id = -1", "23503", "fk_categoria_usuario_atualizacao"),
                Arguments.of("tb_produto", "codigo_barras = ' '", "23514", "ck_produto_codigo_barras"),
                Arguments.of("tb_produto", "codigo_barras = ' 0012345678905 '", "23514", "ck_produto_codigo_barras"),
                Arguments.of("tb_produto", "codigo_barras = NULL", "23502", "codigo_barras"),
                Arguments.of("tb_produto", "nome = ' '", "23514", "ck_produto_nome"),
                Arguments.of("tb_produto", "nome = NULL", "23502", "nome"),
                Arguments.of("tb_produto", "preco = 0", "23514", "ck_produto_preco"),
                Arguments.of("tb_produto", "preco = -1", "23514", "ck_produto_preco"),
                Arguments.of("tb_produto", "preco = 'NaN'", "23514", "ck_produto_preco"),
                Arguments.of("tb_produto", "preco = NULL", "23502", "preco"),
                Arguments.of("tb_produto", "categoria_id = -1", "23503", "fk_produto_categoria"),
                Arguments.of("tb_produto", "categoria_id = NULL", "23502", "categoria_id"),
                Arguments.of("tb_produto", "ativo = NULL", "23502", "ativo"),
                Arguments.of("tb_produto", "data_criacao = NULL", "23502", "data_criacao"),
                Arguments.of("tb_produto", "data_atualizacao = NULL", "23502", "data_atualizacao"),
                Arguments.of("tb_produto", "usuario_criacao_id = -1", "23503", "fk_produto_usuario_criacao"),
                Arguments.of("tb_produto", "usuario_atualizacao_id = -1", "23503", "fk_produto_usuario_atualizacao")
        );
    }
}
