package com.restaurant.management.entity;

import java.time.Instant;
import jakarta.persistence.*;

@Entity
@Table(name = "tb_comanda")
public class Comanda {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true)
    private Integer numero;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private StatusComanda status;
    @Column(name = "data_criacao", nullable = false, updatable = false)
    private Instant dataCriacao;
    @Column(name = "data_atualizacao", nullable = false)
    private Instant dataAtualizacao;
    @Version @Column(nullable = false)
    private Long versao;

    protected Comanda() {}
    public Long getId() { return id; }
    public Integer getNumero() { return numero; }
    public StatusComanda getStatus() { return status; }
    public Instant getDataCriacao() { return dataCriacao; }
    public Instant getDataAtualizacao() { return dataAtualizacao; }
    public Long getVersao() { return versao; }
    public void alterarStatus(StatusComanda status, Instant instante) {
        this.status = status;
        this.dataAtualizacao = instante;
    }
}
