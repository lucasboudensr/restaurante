package com.restaurant.management.dto;
import java.time.Instant;
import java.util.UUID;
import com.restaurant.management.entity.*;
public record MovimentacaoResponse(Long id, Long produtoId, UUID chave, TipoMovimentacao tipo,
 int quantidade, int saldoAnterior, int saldoPosterior, Instant data, Long usuarioId,
 String responsavel, String justificativa) {
 public static MovimentacaoResponse de(MovimentacaoEstoque m) {
  return new MovimentacaoResponse(m.getId(),m.getProduto().getId(),m.getChave(),m.getTipo(),
   m.getQuantidade(),m.getSaldoAnterior(),m.getSaldoPosterior(),m.getData(),m.getUsuario().getId(),
   m.getUsuario().getNome(),m.getJustificativa());
 }
}
