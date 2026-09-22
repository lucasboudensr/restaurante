package com.restaurant.management.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.restaurant.management.repository.PerfilRepository;
import com.restaurant.management.repository.UsuarioRepository;

class AdminBootstrapValidacaoTests {
    @ParameterizedTest
    @CsvSource({"Administrador,invalido,Senha-Teste@123", "Administrador,admin@example.invalid,curta"})
    void deveAplicarAsMesmasRegrasDoCadastro(String nome, String email, String senha) {
        var usuarios = mock(UsuarioRepository.class);
        var encoder = mock(PasswordEncoder.class);
        var service = new AdminBootstrapService(usuarios, mock(PerfilRepository.class), encoder, nome, email, senha);
        assertThatThrownBy(() -> service.run(new DefaultApplicationArguments())).isInstanceOf(IllegalStateException.class);
        verify(usuarios, never()).save(any()); verifyNoInteractions(encoder);
    }
}
