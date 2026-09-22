package com.restaurant.management.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.restaurant.management.entity.Perfil;
import com.restaurant.management.repository.PerfilRepository;
import com.restaurant.management.repository.UsuarioRepository;

class AdminBootstrapConcurrencyTests {

    @Test
    void deveTratarConflitoDeInicializacaoConcorrenteComoOperacaoIdempotente() {
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        PerfilRepository perfis = mock(PerfilRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(usuarios.findByEmailIgnoreCase("admin@restaurante.local")).thenReturn(Optional.empty());
        when(perfis.findByNome("ROLE_ADMIN")).thenReturn(Optional.of(mock(Perfil.class)));
        when(encoder.encode("senha-forte")).thenReturn("hash-bcrypt");
        when(usuarios.save(any())).thenThrow(new DataIntegrityViolationException("email duplicado"));

        AdminBootstrapService service = new AdminBootstrapService(
                usuarios, perfis, encoder, " Administrador ", " ADMIN@Restaurante.Local ", "senha-forte");

        assertThatCode(() -> service.run(mock(ApplicationArguments.class))).doesNotThrowAnyException();
    }
}
