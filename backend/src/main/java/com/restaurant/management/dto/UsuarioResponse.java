package com.restaurant.management.dto;

import java.time.Instant;
import java.util.List;
import com.restaurant.management.entity.Perfil;
import com.restaurant.management.entity.Usuario;

public record UsuarioResponse(
        Long id, String nome, String email, boolean ativo, List<String> perfis, Instant dataCriacao, Long versao) {

    public static UsuarioResponse de(Usuario usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNome(), usuario.getEmail(), usuario.isEnabled(),
                usuario.getPerfis().stream().map(Perfil::getNome).sorted().toList(), usuario.getDataCriacao(),
                usuario.getVersao());
    }
}
