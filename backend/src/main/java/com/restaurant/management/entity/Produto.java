package com.restaurant.management.entity;

import java.math.BigDecimal;
import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tb_produto")
public class Produto {
    @Column(nullable = false)
    private int saldo = 0;
    @Column(name = "estoque_minimo", nullable = false)
    private int estoqueMinimo = 0;
    public int getSaldo() { return saldo; }
    public int getEstoqueMinimo() { return estoqueMinimo; }
    public void alterarSaldo(int saldo) { this.saldo = saldo; }
    public void alterarEstoqueMinimo(int minimo) { this.estoqueMinimo = minimo; }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_barras", nullable = false, unique = true, length = 50)
    private String codigoBarras;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal preco;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false)
    private boolean ativo = true;

    @Column(name = "data_criacao", nullable = false, updatable = false)
    private Instant dataCriacao;

    @Column(name = "data_atualizacao", nullable = false)
    private Instant dataAtualizacao;

    @Column(name = "usuario_criacao_id", updatable = false)
    private Long usuarioCriacaoId;

    @Column(name = "usuario_atualizacao_id")
    private Long usuarioAtualizacaoId;

    protected Produto() {
    }

    public static Produto criar(String codigoBarras, String nome, BigDecimal preco,
            Categoria categoria, Instant agora, Long usuarioId) {
        Produto produto = new Produto();
        produto.codigoBarras = codigoBarras;
        produto.nome = nome;
        produto.preco = preco;
        produto.categoria = categoria;
        produto.dataCriacao = agora;
        produto.dataAtualizacao = agora;
        produto.usuarioCriacaoId = usuarioId;
        produto.usuarioAtualizacaoId = usuarioId;
        return produto;
    }

    public void atualizar(String codigoBarras, String nome, BigDecimal preco,
            Categoria categoria, Instant agora, Long usuarioId) {
        if (this.codigoBarras.equals(codigoBarras) && this.nome.equals(nome)
                && this.preco.compareTo(preco) == 0 && this.categoria.getId().equals(categoria.getId())) {
            return;
        }
        this.codigoBarras = codigoBarras;
        this.nome = nome;
        this.preco = preco;
        this.categoria = categoria;
        this.dataAtualizacao = agora;
        this.usuarioAtualizacaoId = usuarioId;
    }

    public void inativar(Instant agora, Long usuarioId) {
        if (ativo) {
            ativo = false;
            dataAtualizacao = agora;
            usuarioAtualizacaoId = usuarioId;
        }
    }

    public Long getId() { return id; }
    public String getCodigoBarras() { return codigoBarras; }
    public String getNome() { return nome; }
    public BigDecimal getPreco() { return preco; }
    public Categoria getCategoria() { return categoria; }
    public boolean isAtivo() { return ativo; }
    public Instant getDataCriacao() { return dataCriacao; }
    public Instant getDataAtualizacao() { return dataAtualizacao; }
    public Long getUsuarioCriacaoId() { return usuarioCriacaoId; }
    public Long getUsuarioAtualizacaoId() { return usuarioAtualizacaoId; }
}
