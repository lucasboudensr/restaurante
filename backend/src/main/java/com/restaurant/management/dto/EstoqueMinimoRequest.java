package com.restaurant.management.dto;
import jakarta.validation.constraints.*;
public record EstoqueMinimoRequest(@NotNull @PositiveOrZero Integer estoqueMinimo) { }
