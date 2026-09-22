package com.restaurant.management.dto;

import java.math.BigDecimal;
import java.time.Instant;
import com.restaurant.management.entity.Produto;

public record ProdutoResponse(Long id, String codigoBarras, String nome, BigDecimal preco,
        CategoriaResponse categoria, boolean ativo, Instant dataCriacao, Instant dataAtualizacao,
        Long usuarioCriacaoId, Long usuarioAtualizacaoId) {
    public static ProdutoResponse de(Produto produto) {
        return new ProdutoResponse(produto.getId(), produto.getCodigoBarras(), produto.getNome(), produto.getPreco(),
                CategoriaResponse.de(produto.getCategoria()), produto.isAtivo(), produto.getDataCriacao(),
                produto.getDataAtualizacao(), produto.getUsuarioCriacaoId(), produto.getUsuarioAtualizacaoId());
    }
}
