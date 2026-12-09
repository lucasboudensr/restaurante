package com.restaurant.management.dto;

import java.math.BigDecimal;
import java.time.Instant;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.restaurant.management.entity.*;

public record ItemPesoResponse(Long id, Integer numeroComanda, TipoItem tipo, Integer pesoEmGramas,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal precoKg,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal valor, Instant dataLancamento) {
    public static ItemPesoResponse de(ItemComanda item) {
        return new ItemPesoResponse(item.getId(), item.getComanda().getNumero(), item.getTipo(),
            item.getPesoEmGramas(), item.getPrecoKg(), item.getValor(), item.getDataLancamento());
    }
}
