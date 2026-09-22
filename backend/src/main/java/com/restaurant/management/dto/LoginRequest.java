package com.restaurant.management.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 150) String email,
        @NotBlank @Size(max = 72) String senha) {
    @jakarta.validation.constraints.AssertTrue
    @com.fasterxml.jackson.annotation.JsonIgnore
    public boolean isSenhaDentroDoLimiteBcrypt() {
        return senha == null || senha.getBytes(java.nio.charset.StandardCharsets.UTF_8).length <= 72;
    }
}
