package com.restaurant.management.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.*;

@Entity
@Table(name = "tb_item_comanda")
public class ItemComanda {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "comanda_id") private Comanda comanda;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private TipoItem tipo;
    @Column(name = "peso_em_gramas") private Integer pesoEmGramas;
    @Column(name = "preco_kg", precision = 10, scale = 2) private BigDecimal precoKg;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal valor;
    @Column(name = "chave_idempotencia", nullable = false, unique = true) private UUID chaveIdempotencia;
    @Column(nullable = false, length = 254) private String operador;
    @Column(name = "data_lancamento", nullable = false) private Instant dataLancamento;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "produto_id") private Produto produto;
    @Column(length = 150) private String descricao;
    @Column(name = "codigo_barras", length = 50) private String codigoBarras;
    private Integer quantidade;
    @Column(name = "preco_unitario", precision = 10, scale = 2) private BigDecimal precoUnitario;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private StatusItem status = StatusItem.ATIVO;
    @Column(name = "data_cancelamento") private Instant dataCancelamento;
    @Column(name = "operador_cancelamento", length = 254) private String operadorCancelamento;
    @Column(length = 500) private String justificativa;
    @Column(name = "movimento_venda_id") private Long movimentoVendaId;
    @Column(name = "movimento_estorno_id") private Long movimentoEstornoId;

    public ItemComanda(Comanda comanda, Produto produto, int quantidade, UUID chave,
            String operador, Instant instante, Long movimentoVendaId) {
        this.comanda = comanda; this.tipo = TipoItem.UNITARIO; this.produto = produto;
        this.descricao = produto.getNome(); this.codigoBarras = produto.getCodigoBarras(); this.quantidade = quantidade; this.precoUnitario = produto.getPreco();
        this.valor = precoUnitario.multiply(BigDecimal.valueOf(quantidade));
        this.chaveIdempotencia = chave; this.operador = operador; this.dataLancamento = instante;
        this.movimentoVendaId = movimentoVendaId;
    }
    public void cancelar(String motivo, String operador, Instant instante, Long estorno) {
        this.status = StatusItem.CANCELADO; this.justificativa = motivo;
        this.operadorCancelamento = operador; this.dataCancelamento = instante; this.movimentoEstornoId = estorno;
    }
    public Produto getProduto() { return produto; }
    public String getCodigoBarras() { return codigoBarras; }
    public String getDescricao() { return descricao; }
    public Integer getQuantidade() { return quantidade; }
    public BigDecimal getPrecoUnitario() { return precoUnitario; }
    public StatusItem getStatus() { return status; }
    public Instant getDataCancelamento() { return dataCancelamento; }
    public String getOperadorCancelamento() { return operadorCancelamento; }
    public String getJustificativa() { return justificativa; }
    public java.util.UUID getChaveIdempotencia() { return chaveIdempotencia; }
    public Long getMovimentoVendaId() { return movimentoVendaId; }
    public Long getMovimentoEstornoId() { return movimentoEstornoId; }
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "venda_id") private Venda venda;
    public void vincularVenda(Venda venda) { this.venda = venda; }
    public boolean isFinalizado() { return venda != null; }
    @Column(name = "data_encerramento") private Instant dataEncerramento;
    public void encerrarSemVenda(Instant instante) { this.dataEncerramento = instante; }
    protected ItemComanda() {}
    public ItemComanda(Comanda comanda, Integer peso, BigDecimal preco, BigDecimal valor,
            UUID chave, String operador, Instant instante) {
        this.comanda = comanda; this.tipo = TipoItem.PESO; this.pesoEmGramas = peso;
        this.precoKg = preco; this.valor = valor; this.chaveIdempotencia = chave;
        this.operador = operador; this.dataLancamento = instante;
    }
    public Long getId() { return id; }
    public Comanda getComanda() { return comanda; }
    public TipoItem getTipo() { return tipo; }
    public Integer getPesoEmGramas() { return pesoEmGramas; }
    public BigDecimal getPrecoKg() { return precoKg; }
    public BigDecimal getValor() { return valor; }
    public String getOperador() { return operador; }
    public Instant getDataLancamento() { return dataLancamento; }
}
