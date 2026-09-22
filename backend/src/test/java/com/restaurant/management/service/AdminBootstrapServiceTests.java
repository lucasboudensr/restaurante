package com.restaurant.management.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.restaurant.management.entity.Perfil;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.repository.PerfilRepository;
import com.restaurant.management.repository.UsuarioRepository;

class AdminBootstrapServiceTests {

    @Test
    void deveCriarAdminComSenhaCodificadaQuandoHabilitado() {
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        PerfilRepository perfis = mock(PerfilRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        Perfil admin = mock(Perfil.class);
        when(usuarios.findByEmailIgnoreCase("admin@restaurante.local")).thenReturn(Optional.empty());
        when(perfis.findByNome("ROLE_ADMIN")).thenReturn(Optional.of(admin));
        when(encoder.encode("senha-forte")).thenReturn("hash-bcrypt");
        AdminBootstrapService service = new AdminBootstrapService(
                usuarios, perfis, encoder, "Administrador", "admin@restaurante.local", "senha-forte");

        service.run(mock(ApplicationArguments.class));

        verify(encoder).encode("senha-forte");
        verify(usuarios).save(org.mockito.ArgumentMatchers.any(Usuario.class));
    }

    @Test
    void deveSerIdempotenteEExigirCredenciais() {
        UsuarioRepository usuarios = mock(UsuarioRepository.class);
        PerfilRepository perfis = mock(PerfilRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(usuarios.findByEmailIgnoreCase("existente@restaurante.local"))
                .thenReturn(Optional.of(mock(Usuario.class)));
        AdminBootstrapService existente = new AdminBootstrapService(
                usuarios, perfis, encoder, "Admin", "existente@restaurante.local", "senha");
        existente.run(mock(ApplicationArguments.class));
        verify(usuarios, never()).save(org.mockito.ArgumentMatchers.any());

        AdminBootstrapService incompleto = new AdminBootstrapService(
                usuarios, perfis, encoder, "Admin", "", "");
        assertThatThrownBy(() -> incompleto.run(mock(ApplicationArguments.class)))
                .isInstanceOf(IllegalStateException.class);
    }
}
