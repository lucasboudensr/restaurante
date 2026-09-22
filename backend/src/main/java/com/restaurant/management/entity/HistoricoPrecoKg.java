package com.restaurant.management.entity;

import java.math.BigDecimal;
import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_historico_preco_kg")
public class HistoricoPrecoKg {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "valor_anterior", nullable = false, precision = 10, scale = 2, updatable = false)
    private BigDecimal valorAnterior;

    @Column(name = "novo_valor", nullable = false, precision = 10, scale = 2, updatable = false)
    private BigDecimal novoValor;

    @Column(name = "data_alteracao", nullable = false, updatable = false)
    private Instant dataAlteracao;

    @Column(name = "usuario_id", nullable = false, updatable = false)
    private Long usuarioId;

    protected HistoricoPrecoKg() {
    }

    public HistoricoPrecoKg(BigDecimal valorAnterior, BigDecimal novoValor, Instant dataAlteracao, Long usuarioId) {
        this.valorAnterior = valorAnterior;
        this.novoValor = novoValor;
        this.dataAlteracao = dataAlteracao;
        this.usuarioId = usuarioId;
    }
}
