package com.restaurant.management.dto;

import java.util.Set;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record UsuarioAtualizacaoRequest(
        @NotBlank @Size(max = 150) String nome,
        @NotBlank @Email @Size(max = 150) String email,
        @Size(min = 8, max = 72) String senha,
        @NotEmpty Set<@NotBlank @Pattern(regexp = "ROLE_(ADMIN|GERENTE|CAIXA|BALANCA)") String> perfis,
        @PositiveOrZero Long versao) {
}
