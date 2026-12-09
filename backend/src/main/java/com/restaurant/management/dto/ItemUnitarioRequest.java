package com.restaurant.management.dto;
import java.util.UUID;
import jakarta.validation.constraints.*;
public record ItemUnitarioRequest(@NotBlank @Size(max=50) String codigoBarras,
        @NotNull @Positive Integer quantidade, @NotNull UUID chaveIdempotencia) { }
