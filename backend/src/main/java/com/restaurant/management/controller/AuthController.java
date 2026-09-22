package com.restaurant.management.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.management.dto.LoginRequest;
import com.restaurant.management.dto.LoginResponse;
import com.restaurant.management.dto.UsuarioAutenticadoResponse;
import com.restaurant.management.security.JwtTokenProvider;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    public AuthController(AuthenticationManager authenticationManager, JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        Authentication autenticacao = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.email(), request.senha()));
        UserDetails usuario = (UserDetails) autenticacao.getPrincipal();
        String token = tokenProvider.gerarToken(usuario);

        return ResponseEntity.ok(
                new LoginResponse(token, "Bearer", tokenProvider.getExpiracaoEmSegundos()));
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioAutenticadoResponse> usuarioAutenticado(Authentication autenticacao) {
        List<String> perfis = autenticacao.getAuthorities().stream()
                .map(Object::toString)
                .toList();
        return ResponseEntity.ok(new UsuarioAutenticadoResponse(autenticacao.getName(), perfis));
    }
}
