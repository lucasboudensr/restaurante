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
@Table(name = "tb_parametro_sistema")
public class ParametroSistema {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String chave;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @Column(name = "data_criacao", nullable = false, insertable = false, updatable = false)
    private Instant dataCriacao;

    @Column(name = "data_atualizacao", nullable = false)
    private Instant dataAtualizacao;

    @Column(name = "usuario_criacao_id", updatable = false)
    private Long usuarioCriacaoId;

    @Column(name = "usuario_atualizacao_id")
    private Long usuarioAtualizacaoId;

    protected ParametroSistema() {
    }

    public BigDecimal getValor() {
        return valor;
    }

    public Instant getDataAtualizacao() {
        return dataAtualizacao;
    }

    public Long getUsuarioAtualizacaoId() {
        return usuarioAtualizacaoId;
    }

    public void alterarValor(BigDecimal valor, Instant data, Long usuarioId) {
        this.valor = valor;
        this.dataAtualizacao = data;
        this.usuarioAtualizacaoId = usuarioId;
    }
}
