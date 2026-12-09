package com.restaurant.management.repository;

import com.restaurant.management.dto.RelatorioResponse.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.sql.Timestamp;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RelatorioRepository {
    private final JdbcTemplate jdbc;
    public RelatorioRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public List<Dia> dias(Instant inicio, Instant fim) {
        return jdbc.query("""
            SELECT (data_finalizacao AT TIME ZONE 'America/Sao_Paulo')::date dia,
                   sum(total) total, count(*) quantidade FROM tb_venda
            WHERE data_finalizacao >= ? AND data_finalizacao < ? GROUP BY 1 ORDER BY 1
            """, (r, n) -> new Dia(r.getDate("dia").toLocalDate(), r.getBigDecimal("total"), r.getLong("quantidade")), Timestamp.from(inicio), Timestamp.from(fim));
    }
    public BigDecimal gramas(Instant inicio, Instant fim) {
        return jdbc.queryForObject("""
            SELECT coalesce(sum(i.peso_em_gramas),0) FROM tb_item_comanda i JOIN tb_venda v ON v.id=i.venda_id
            WHERE v.data_finalizacao >= ? AND v.data_finalizacao < ? AND i.status='ATIVO' AND i.tipo='PESO'
            """, BigDecimal.class, Timestamp.from(inicio), Timestamp.from(fim));
    }
    public List<Pagamento> pagamentos(Instant inicio, Instant fim) {
        // Aggregate per sale first: multiple cash payments must not subtract change multiple times.
        return jdbc.query("""
            SELECT p.forma, sum(p.valor - CASE WHEN p.forma='DINHEIRO' THEN p.troco ELSE 0 END) valor
            FROM (SELECT v.id, p.forma, sum(p.valor) valor, v.troco
                  FROM tb_pagamento_venda p JOIN tb_venda v ON v.id=p.venda_id
                  WHERE v.data_finalizacao >= ? AND v.data_finalizacao < ?
                  GROUP BY v.id, p.forma, v.troco) p
            GROUP BY p.forma ORDER BY valor DESC, p.forma
            """, (r,n) -> new Pagamento(r.getString("forma"), r.getBigDecimal("valor")), Timestamp.from(inicio), Timestamp.from(fim));
    }
    public List<Produto> produtos(Instant inicio, Instant fim) {
        return jdbc.query("""
            SELECT i.produto_id, (array_agg(i.descricao ORDER BY v.data_finalizacao DESC, i.id DESC))[1] descricao,
                   sum(i.quantidade) quantidade, sum(i.valor) valor
            FROM tb_item_comanda i JOIN tb_venda v ON v.id=i.venda_id
            WHERE v.data_finalizacao >= ? AND v.data_finalizacao < ? AND i.status='ATIVO' AND i.tipo='UNITARIO'
            GROUP BY i.produto_id ORDER BY quantidade DESC, i.produto_id
            """, (r,n) -> new Produto(r.getLong("produto_id"), r.getString("descricao"), r.getLong("quantidade"), r.getBigDecimal("valor")), Timestamp.from(inicio), Timestamp.from(fim));
    }
}
