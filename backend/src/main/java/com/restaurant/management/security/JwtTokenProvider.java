package com.restaurant.management.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.security.SecureRandom;
import java.util.Date;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import com.restaurant.management.entity.Usuario;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Component
public class JwtTokenProvider {

    private final SecretKey chave;
    private final Duration expiracao;
    private final Clock clock;

    @Autowired
    public JwtTokenProvider(
            @Value("${security.jwt.secret:}") String segredoBase64,
            @Value("${security.jwt.expiration}") Duration expiracao,
            @Value("${security.jwt.test-mode:false}") boolean modoTeste, Clock clock) {
        if (expiracao == null || expiracao.toSeconds() <= 0) {
            throw new IllegalArgumentException("A expiração JWT deve ser de pelo menos um segundo");
        }
        this.clock = clock;
        if (segredoBase64.isBlank()) {
            if (!modoTeste) {
                throw new IllegalStateException("JWT_SECRET é obrigatório fora do ambiente de testes");
            }
            byte[] segredo = new byte[32];
            new SecureRandom().nextBytes(segredo);
            this.chave = Keys.hmacShaKeyFor(segredo);
        } else {
            this.chave = Keys.hmacShaKeyFor(Decoders.BASE64.decode(segredoBase64));
        }
        this.expiracao = expiracao;
    }

    public JwtTokenProvider(String segredoBase64, Duration expiracao) {
        this(segredoBase64, expiracao, false, Clock.systemUTC());
    }

    public String gerarToken(UserDetails usuario) {
        Instant agora = clock.instant();
        List<String> perfis = usuario.getAuthorities().stream()
                .map(Object::toString)
                .toList();

        return Jwts.builder()
                .subject(usuario.getUsername())
                .claim("roles", perfis)
                .claim("uid", usuario instanceof Usuario conta && conta.getId() != null ? conta.getId().toString() : null)
                .issuedAt(Date.from(agora))
                .expiration(Date.from(agora.plus(expiracao)))
                .signWith(chave)
                .compact();
    }

    public boolean validarToken(String token) {
        try {
            extrairClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException exception) {
            return false;
        }
    }

    public String extrairUsuario(String token) {
        return extrairClaims(token).getSubject();
    }

    public Claims extrairClaims(String token) {
        return Jwts.parser()
                .clock(() -> Date.from(clock.instant()))
                .verifyWith(chave)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long getExpiracaoEmSegundos() {
        return expiracao.toSeconds();
    }
}
