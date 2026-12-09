package com.restaurant.management.dto;
import java.math.BigDecimal;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import com.restaurant.management.entity.FormaPagamento;
public record FinalizarVendaRequest(@NotNull @Positive Integer numeroComanda,
    @NotNull UUID chaveIdempotencia, @NotNull @PositiveOrZero Long versao,
    @NotEmpty List<@NotNull @Positive Long> itensIds,
    @NotEmpty @Size(max=50) List<@NotNull @Valid Pagamento> pagamentos) {
    public record Pagamento(@NotNull FormaPagamento forma,
        @NotNull @DecimalMin("0.01") @Digits(integer=16, fraction=2) BigDecimal valor) {}
}
