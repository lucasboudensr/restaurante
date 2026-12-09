package com.restaurant.management.dto;
import java.math.BigDecimal;
import java.time.Instant;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.restaurant.management.entity.*;
public record ItemComandaResponse(Long id, TipoItem tipo, StatusItem status, Long produtoId,
        String descricao, Integer quantidade, Integer pesoEmGramas,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal precoUnitario,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal precoKg,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal valor,
        Instant dataLancamento, Instant dataCancelamento, String justificativa,
        Long movimentoVendaId, Long movimentoEstornoId) {
    public static ItemComandaResponse de(ItemComanda i) {
        return new ItemComandaResponse(i.getId(), i.getTipo(), i.getStatus(),
            i.getProduto()==null ? null : i.getProduto().getId(),
            i.getTipo()==TipoItem.PESO ? "Refeição por peso" : i.getDescricao(),
            i.getQuantidade(), i.getPesoEmGramas(), i.getPrecoUnitario(), i.getPrecoKg(), i.getValor(),
            i.getDataLancamento(), i.getDataCancelamento(), i.getJustificativa(),
            i.getMovimentoVendaId(), i.getMovimentoEstornoId());
    }
}
