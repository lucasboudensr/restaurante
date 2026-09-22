package com.restaurant.management.entity;
import java.time.Instant;
import java.util.UUID;
import jakarta.persistence.*;
@Entity
@Table(name = "tb_movimentacao_estoque")
public class MovimentacaoEstoque {
 @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
 private Long id;
 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "produto_id", nullable = false)
 private Produto produto;
 @ManyToOne(fetch = FetchType.LAZY, optional = false)
 @JoinColumn(name = "usuario_id", nullable = false)
 private Usuario usuario;
 @Column(nullable = false, unique = true)
 private UUID chave;
 @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
 private TipoMovimentacao tipo;
 @Column(nullable = false)
 private int quantidade;
 @Column(name = "saldo_anterior", nullable = false)
 private int saldoAnterior;
 @Column(name = "saldo_posterior", nullable = false)
 private int saldoPosterior;
 @Column(nullable = false)
 private Instant data;
 @Column(nullable = false, length = 500)
 private String justificativa;
 protected MovimentacaoEstoque() { }
 public MovimentacaoEstoque(Produto produto, Usuario usuario, UUID chave, TipoMovimentacao tipo,
   int quantidade, int anterior, int posterior, Instant data, String justificativa) {
  this.produto = produto; this.usuario = usuario; this.chave = chave; this.tipo = tipo;
  this.quantidade = quantidade; this.saldoAnterior = anterior; this.saldoPosterior = posterior;
  this.data = data; this.justificativa = justificativa;
 }
 public Long getId() { return id; }
 public Produto getProduto() { return produto; }
 public Usuario getUsuario() { return usuario; }
 public UUID getChave() { return chave; }
 public TipoMovimentacao getTipo() { return tipo; }
 public int getQuantidade() { return quantidade; }
 public int getSaldoAnterior() { return saldoAnterior; }
 public int getSaldoPosterior() { return saldoPosterior; }
 public Instant getData() { return data; }
 public String getJustificativa() { return justificativa; }
}
