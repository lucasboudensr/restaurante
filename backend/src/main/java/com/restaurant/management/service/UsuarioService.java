package com.restaurant.management.service;

import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import com.restaurant.management.dto.PaginaResponse;
import com.restaurant.management.dto.UsuarioAtualizacaoRequest;
import com.restaurant.management.dto.UsuarioCriacaoRequest;
import com.restaurant.management.dto.UsuarioResponse;
import com.restaurant.management.entity.Perfil;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.exception.ConflitoException;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import com.restaurant.management.repository.PerfilRepository;
import com.restaurant.management.repository.UsuarioRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@Service
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasRole('ROLE_ADMIN')")
public class UsuarioService {
    private final UsuarioRepository usuarios;
    private final PerfilRepository perfis;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarios, PerfilRepository perfis, PasswordEncoder passwordEncoder) {
        this.usuarios = usuarios;
        this.perfis = perfis;
        this.passwordEncoder = passwordEncoder;
    }

    public PaginaResponse<UsuarioResponse> listar(@NotNull @Size(max = 150) String filtro,
            @Min(0) int page, @Min(1) @Max(100) int size) {
        var pageable = PageRequest.of(page, size, Sort.by("id"));
        var pagina = filtro.isBlank() ? usuarios.findAll(pageable) : usuarios.pesquisar(filtro.trim(), pageable);
        return PaginaResponse.de(pagina.map(UsuarioResponse::de));
    }

    public UsuarioResponse buscar(@NotNull @Positive Long id) {
        return UsuarioResponse.de(encontrar(id));
    }

    @Transactional
    public UsuarioResponse criar(@NotNull @Valid UsuarioCriacaoRequest request) {
        String email = normalizarEmail(request.email());
        verificarEmailDisponivel(email, null);
        Set<Perfil> perfisUsuario = buscarPerfis(request.perfis());
        Usuario usuario = Usuario.criarComSenhaCodificada(request.nome().trim(), email,
                codificarSenha(request.senha()), perfisUsuario.iterator().next());
        usuario.atualizar(request.nome().trim(), email, perfisUsuario);
        return UsuarioResponse.de(usuarios.saveAndFlush(usuario));
    }

    @Transactional
    public UsuarioResponse atualizar(@NotNull @Positive Long id, @NotNull @Valid UsuarioAtualizacaoRequest request) {
        Usuario usuario = encontrar(id);
        verificarVersao(usuario, request.versao());
        String email = normalizarEmail(request.email());
        verificarEmailDisponivel(email, id);
        usuario.atualizar(request.nome().trim(), email, buscarPerfis(request.perfis()));
        if (request.senha() != null) {
            usuario.alterarSenhaCodificada(codificarSenha(request.senha()));
        }
        return UsuarioResponse.de(usuarios.saveAndFlush(usuario));
    }

    @Transactional
    public UsuarioResponse alterarAtivo(@NotNull @Positive Long id, boolean ativo, Long versao) {
        Usuario usuario = encontrar(id);
        verificarVersao(usuario, versao);
        usuario.alterarAtivo(ativo);
        return UsuarioResponse.de(usuarios.saveAndFlush(usuario));
    }

    private Usuario encontrar(Long id) {
        return usuarios.findById(id).orElseThrow(RecursoNaoEncontradoException::new);
    }

    private Set<Perfil> buscarPerfis(Set<String> nomes) {
        Set<Perfil> resultado = new HashSet<>();
        for (String nome : nomes) {
            resultado.add(perfis.findByNome(nome).orElseThrow(() -> new IllegalArgumentException("Perfil inválido")));
        }
        return resultado;
    }

    private void verificarEmailDisponivel(String email, Long id) {
        usuarios.findByEmailIgnoreCase(email).filter(usuario -> !usuario.getId().equals(id))
                .ifPresent(usuario -> { throw new ConflitoException(); });
    }

    private void verificarVersao(Usuario usuario, Long versaoEsperada) {
        if (versaoEsperada != null && !versaoEsperada.equals(usuario.getVersao())) {
            throw new ConflitoException();
        }
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String codificarSenha(String senha) {
        if (senha.isBlank() || senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Senha inválida");
        }
        return passwordEncoder.encode(senha);
    }
}
