package com.restaurant.management.dto;

import java.util.UUID;
import jakarta.validation.constraints.*;

public record ItemPesoRequest(@NotNull @Positive Integer pesoEmGramas, @NotNull UUID chaveIdempotencia) {}
