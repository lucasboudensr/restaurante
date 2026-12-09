package com.restaurant.management.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record ComandaVersaoRequest(@NotNull @PositiveOrZero Long versao) {}
