package com.restaurant.management.security;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.*;
import java.util.Date;
import org.junit.jupiter.api.*;
import org.springframework.mock.web.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.*;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;

class JwtRegressaoTests {
    private static final String SEGREDO = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
    @AfterEach void limpar() { SecurityContextHolder.clearContext(); }

    @Test void deveUsarMesmoRelogioNaEmissaoEValidacao() {
        Instant agora = Instant.parse("2026-09-01T12:00:00Z");
        var emissor = new JwtTokenProvider(SEGREDO, Duration.ofHours(1), false, Clock.fixed(agora, ZoneOffset.UTC));
        var token = emissor.gerarToken(User.withUsername("teste@example.invalid").password("nao-usada").roles("ADMIN").build());
        assertThat(emissor.extrairClaims(token).getIssuedAt()).isEqualTo(Date.from(agora));
        assertThat(emissor.extrairClaims(token).getExpiration()).isEqualTo(Date.from(agora.plusSeconds(3600)));
        var expirado = new JwtTokenProvider(SEGREDO, Duration.ofHours(1), false, Clock.fixed(agora.plusSeconds(3601), ZoneOffset.UTC));
        assertThat(expirado.validarToken(token)).isFalse();
    }
    @Test void deveRejeitarConfiguracaoDeExpiracaoInvalida() {
        for (var duracao : new Duration[] { Duration.ZERO, Duration.ofSeconds(-1), Duration.ofMillis(999) }) {
            assertThatThrownBy(() -> new JwtTokenProvider(SEGREDO, duracao)).isInstanceOf(IllegalArgumentException.class);
        }
    }
    @Test void deveTratarFalhaNaLeituraJwtComoNaoAutenticado() throws Exception {
        var provider = mock(JwtTokenProvider.class);
        var usuarios = mock(UserDetailsService.class);
        when(provider.extrairClaims("token")).thenThrow(new MalformedJwtException("Detalhe interno"));
        var request = new MockHttpServletRequest(); request.addHeader("Authorization", "Bearer token");
        var chain = new MockFilterChain(); var response = new MockHttpServletResponse();
        new JwtAuthenticationFilter(provider, usuarios).doFilter(request, response, chain);
        assertThat(chain.getRequest()).isSameAs(request);
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(provider, times(1)).extrairClaims("token"); verifyNoInteractions(usuarios);
    }
    @Test void deveRecusarClaimsSemIdentidadeSemConsultarBanco() throws Exception {
        var provider = mock(JwtTokenProvider.class); var usuarios = mock(UserDetailsService.class);
        when(provider.extrairClaims("token")).thenReturn(Jwts.claims().build());
        var request = new MockHttpServletRequest(); request.addHeader("Authorization", "Bearer token");
        new JwtAuthenticationFilter(provider, usuarios).doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        verifyNoInteractions(usuarios); assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }
}
