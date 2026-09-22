package com.restaurant.management.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

class JwtTokenProviderTests {

    private static final String SEGREDO_BASE64 =
            "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private JwtTokenProvider tokenProvider;

    @BeforeEach
    void configurar() {
        tokenProvider = new JwtTokenProvider(SEGREDO_BASE64, Duration.ofHours(1));
    }

    @Test
    void deveGerarValidarEExtrairClaimsDoToken() {
        UserDetails usuario = User.withUsername("admin@restaurante.com")
                .password("senha-nao-utilizada-no-token")
                .roles("ADMIN")
                .build();

        String token = tokenProvider.gerarToken(usuario);

        assertThat(tokenProvider.validarToken(token)).isTrue();
        assertThat(tokenProvider.extrairUsuario(token)).isEqualTo("admin@restaurante.com");
        assertThat(tokenProvider.extrairClaims(token).get("roles"))
                .isEqualTo(java.util.List.of("ROLE_ADMIN"));
        assertThat(tokenProvider.getExpiracaoEmSegundos()).isEqualTo(3600);
    }

    @Test
    void deveRejeitarTokenInvalido() {
        assertThat(tokenProvider.validarToken("token.invalido.assinatura")).isFalse();
        assertThat(tokenProvider.validarToken("")).isFalse();
    }
}
