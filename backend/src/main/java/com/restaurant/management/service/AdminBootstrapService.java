package com.restaurant.management.service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.restaurant.management.entity.Perfil;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.repository.PerfilRepository;
import com.restaurant.management.repository.UsuarioRepository;

@Service
@ConditionalOnProperty(name = "app.bootstrap-admin.enabled", havingValue = "true")
public class AdminBootstrapService implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;
    private final PerfilRepository perfilRepository;
    private final PasswordEncoder passwordEncoder;
    private final String nome;
    private final String email;
    private final String senha;

    public AdminBootstrapService(
            UsuarioRepository usuarioRepository,
            PerfilRepository perfilRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap-admin.name}") String nome,
            @Value("${app.bootstrap-admin.email}") String email,
            @Value("${app.bootstrap-admin.password}") String senha) {
        this.usuarioRepository = usuarioRepository;
        this.perfilRepository = perfilRepository;
        this.passwordEncoder = passwordEncoder;
        this.nome = nome;
        this.email = email;
        this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!StringUtils.hasText(nome) || !StringUtils.hasText(email) || !StringUtils.hasText(senha)
                || senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException(
                    "As credenciais iniciais do administrador são obrigatórias e válidas quando o bootstrap está habilitado");
        }
        String emailNormalizado = email.trim().toLowerCase(Locale.ROOT);
        if (usuarioRepository.findByEmailIgnoreCase(emailNormalizado).isPresent()) {
            return;
        }
        try (var factory = jakarta.validation.Validation.buildDefaultValidatorFactory()) {
            var cadastro = new com.restaurant.management.dto.UsuarioCriacaoRequest(
                    nome.trim(), emailNormalizado, senha, java.util.Set.of("ROLE_ADMIN"));
            if (!factory.getValidator().validate(cadastro).isEmpty()) {
                throw new IllegalStateException("Os dados iniciais do administrador não atendem às regras de cadastro");
            }
        }
        Perfil perfilAdmin = perfilRepository.findByNome("ROLE_ADMIN")
                .orElseThrow(() -> new IllegalStateException("Perfil ROLE_ADMIN não encontrado"));
        Usuario admin = Usuario.criarComSenhaCodificada(
                nome.trim(), emailNormalizado, passwordEncoder.encode(senha), perfilAdmin);
        try {
            usuarioRepository.save(admin);
        } catch (DataIntegrityViolationException conflitoDeInicializacaoConcorrente) {
            // A restrição única de email torna a segunda inicialização um no-op.
        }
    }
}
