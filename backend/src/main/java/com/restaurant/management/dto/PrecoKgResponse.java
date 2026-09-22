package com.restaurant.management.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PrecoKgResponse(BigDecimal valor, Instant dataAtualizacao, Long usuarioAtualizacaoId) {
}
