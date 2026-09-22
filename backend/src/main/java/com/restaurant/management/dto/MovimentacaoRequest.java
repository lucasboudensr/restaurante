package com.restaurant.management.dto;
import java.util.UUID;
import com.restaurant.management.entity.TipoMovimentacao;
import jakarta.validation.constraints.*;
public record MovimentacaoRequest(@NotNull UUID chave, @NotNull TipoMovimentacao tipo,
 @NotNull @Positive Integer quantidade, @NotNull @Size(max = 500) String justificativa) { }
