package com.restaurant.management.entity;
import jakarta.persistence.*;
import java.math.BigDecimal;
@Entity @Table(name="tb_pagamento_venda")
public class PagamentoVenda {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="venda_id") private Venda venda;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=20) private FormaPagamento forma;
 @Column(nullable=false,precision=20,scale=2) private BigDecimal valor;
 protected PagamentoVenda(){}
 public PagamentoVenda(Venda venda,FormaPagamento forma,BigDecimal valor){this.venda=venda;this.forma=forma;this.valor=valor;}
 public FormaPagamento getForma(){return forma;} public BigDecimal getValor(){return valor;}
}
