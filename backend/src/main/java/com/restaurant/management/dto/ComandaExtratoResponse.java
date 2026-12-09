package com.restaurant.management.dto;
import java.math.BigDecimal;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonFormat;
public record ComandaExtratoResponse(ComandaResponse comanda, List<ItemComandaResponse> itens,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal subtotalPeso,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal subtotalUnitarios,
        @JsonFormat(shape=JsonFormat.Shape.STRING) BigDecimal total) { }
