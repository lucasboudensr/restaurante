package com.restaurant.management;

import static org.assertj.core.api.Assertions.assertThat;

import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/** Aplica V18 e V19 sobre dados existentes, em schema próprio do banco de testes. */
@SpringBootTest
class VendaUsuarioMigrationIntegrationTests {
    private static final String SCHEMA = "migracao_v19_teste";
    @Autowired DataSource dataSource;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach @AfterEach void limpar() { jdbc.execute("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE"); }

    private void migrar(String versao) {
        Flyway.configure().dataSource(dataSource).schemas(SCHEMA).locations("classpath:db/migration")
                .target(versao).load().migrate();
    }
    private void usuario(int id, String email, String criacao) {
        jdbc.update("INSERT INTO " + SCHEMA + ".tb_usuario(id,nome,email,senha,data_criacao) VALUES (?,'Caixa',?,'hash',?::timestamptz)",
                id, email, criacao);
    }
    private void venda(int id, String operador) {
        // Uma instrução: a validação diferida dos pagamentos ocorre no commit.
        jdbc.update("WITH v AS (INSERT INTO " + SCHEMA + ".tb_venda(id,comanda_id,chave_idempotencia,operador,data_finalizacao,"
                + "versao_comanda,total,total_pago,troco) SELECT ?,min(id),gen_random_uuid(),?,'2026-11-01T12:00:00Z',0,10,10,0 FROM "
                + SCHEMA + ".tb_comanda RETURNING id) INSERT INTO " + SCHEMA + ".tb_pagamento_venda(venda_id,forma,valor) SELECT id,'PIX',10 FROM v",
                id, operador);
    }
    private Long dono(int venda) {
        return jdbc.queryForObject("SELECT operador_id FROM " + SCHEMA + ".tb_venda WHERE id=?", Long.class, venda);
    }

    @Test void vinculaVendasExistentesSomenteAContaCorrespondente() {
        migrar("17");
        usuario(1, "caixa@example.invalid", "2026-10-01T12:00:00Z");
        usuario(2, "reutilizado@example.invalid", "2026-11-20T12:00:00Z");
        jdbc.update("INSERT INTO " + SCHEMA + ".tb_comanda(numero) VALUES (1) ON CONFLICT DO NOTHING");
        // As funções dos triggers usam nomes sem schema; desabilitadas só na carga do legado.
        jdbc.execute("ALTER TABLE " + SCHEMA + ".tb_venda DISABLE TRIGGER USER");
        jdbc.execute("ALTER TABLE " + SCHEMA + ".tb_pagamento_venda DISABLE TRIGGER USER");
        venda(1, "Caixa@example.invalid");
        venda(2, "reutilizado@example.invalid");
        venda(3, "sem.conta@example.invalid");
        jdbc.execute("ALTER TABLE " + SCHEMA + ".tb_venda ENABLE TRIGGER USER");
        jdbc.execute("ALTER TABLE " + SCHEMA + ".tb_pagamento_venda ENABLE TRIGGER USER");

        migrar("19");

        assertThat(dono(1)).isEqualTo(1L);
        assertThat(dono(2)).isNull();
        assertThat(dono(3)).isNull();
        assertThat(jdbc.queryForObject("SELECT operador FROM " + SCHEMA + ".tb_venda WHERE id=1", String.class))
                .isEqualTo("Caixa@example.invalid");
    }
}
