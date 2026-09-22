package com.restaurant.management.dto;
import com.restaurant.management.entity.Produto;
public record PosicaoEstoqueResponse(Long produtoId, String nome, String codigoBarras, boolean ativo,
 int saldo, int estoqueMinimo, boolean baixoEstoque) {
 public static PosicaoEstoqueResponse de(Produto p) {
  return new PosicaoEstoqueResponse(p.getId(),p.getNome(),p.getCodigoBarras(),p.isAtivo(),
   p.getSaldo(),p.getEstoqueMinimo(),p.getSaldo()<p.getEstoqueMinimo());
 }
}
