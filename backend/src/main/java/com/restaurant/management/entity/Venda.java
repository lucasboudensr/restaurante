package com.restaurant.management.entity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
@Entity @Table(name="tb_venda")
public class Venda {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="comanda_id") private Comanda comanda;
 @Column(name="chave_idempotencia",nullable=false,unique=true) private UUID chaveIdempotencia;
 @Column(nullable=false,length=254) private String operador;
 @Column(name="operador_id",updatable=false) private Long operadorId;
 @Column(name="data_finalizacao",nullable=false) private Instant dataFinalizacao;
 @Column(nullable=false,precision=20,scale=2) private BigDecimal total;
 @Column(name="total_pago",nullable=false,precision=20,scale=2) private BigDecimal totalPago;
 @Column(nullable=false,precision=20,scale=2) private BigDecimal troco;
 @Column(name="versao_comanda",nullable=false) private Long versaoComanda;
 @OneToMany(mappedBy="venda",cascade=CascadeType.PERSIST) @OrderBy("id ASC") private List<PagamentoVenda> pagamentos=new ArrayList<>();
 protected Venda() {}
 public Venda(Comanda c, UUID chave, String operador, Long operadorId, Instant data, BigDecimal total, BigDecimal pago, BigDecimal troco) {
 this.comanda=c;this.chaveIdempotencia=chave;this.operador=operador;this.operadorId=operadorId;this.dataFinalizacao=data;this.total=total;this.totalPago=pago;this.troco=troco;this.versaoComanda=c.getVersao(); }
 public void adicionar(FormaPagamento forma,BigDecimal valor){pagamentos.add(new PagamentoVenda(this,forma,valor));}
 public Long getId(){return id;} public Comanda getComanda(){return comanda;}
 public String getOperador(){return operador;} public Long getOperadorId(){return operadorId;} public Instant getDataFinalizacao(){return dataFinalizacao;}
 public BigDecimal getTotal(){return total;} public BigDecimal getTotalPago(){return totalPago;} public BigDecimal getTroco(){return troco;}
 public Long getVersaoComanda(){return versaoComanda;} public List<PagamentoVenda> getPagamentos(){return List.copyOf(pagamentos);}
}
