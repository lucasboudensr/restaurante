package com.restaurant.management.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record UsuarioAtivoRequest(@NotNull Boolean ativo, @PositiveOrZero Long versao) {
}
