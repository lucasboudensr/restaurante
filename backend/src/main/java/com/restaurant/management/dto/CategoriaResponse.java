package com.restaurant.management.dto;

import com.restaurant.management.entity.Categoria;

public record CategoriaResponse(Long id, String nome, boolean ativo) {
    public static CategoriaResponse de(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNome(), categoria.isAtivo());
    }
}
