package com.restaurant.management.service;

import java.time.Clock;
import org.springframework.data.domain.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.exception.*;
import com.restaurant.management.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

@Service
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_GERENTE')")
public class EstoqueService {
    private final ProdutoRepository produtos;
    private final MovimentacaoEstoqueRepository movimentos;
    private final UsuarioRepository usuarios;
    private final Clock clock;

    public EstoqueService(ProdutoRepository produtos, MovimentacaoEstoqueRepository movimentos,
            UsuarioRepository usuarios, Clock clock) {
        this.produtos = produtos; this.movimentos = movimentos; this.usuarios = usuarios; this.clock = clock;
    }

    public PaginaResponse<PosicaoEstoqueResponse> listar(@NotNull @Size(max = 150) String filtro,
            Boolean ativo, boolean baixo, @Min(0) int page, @Min(1) @Max(100) int size) {
        return PaginaResponse.de(produtos.pesquisarEstoque(filtro.trim(), ativo, baixo,
                PageRequest.of(page, size, Sort.by("nome", "id"))).map(PosicaoEstoqueResponse::de));
    }

    public PaginaResponse<MovimentacaoResponse> extrato(@NotNull @Positive Long id,
            @Min(0) int page, @Min(1) @Max(100) int size) {
        if (!produtos.existsById(id)) throw new RecursoNaoEncontradoException();
        return PaginaResponse.de(movimentos.findByProdutoId(id,
                PageRequest.of(page, size, Sort.by("data", "id"))).map(MovimentacaoResponse::de));
    }

    @Transactional
    public PosicaoEstoqueResponse minimo(@NotNull @Positive Long id, @NotNull @Valid EstoqueMinimoRequest request) {
        Produto produto = produtos.buscarParaAtualizacao(id).orElseThrow(RecursoNaoEncontradoException::new);
        validarAtivo(produto);
        produto.alterarEstoqueMinimo(request.estoqueMinimo());
        return PosicaoEstoqueResponse.de(produtos.saveAndFlush(produto));
    }

    @Transactional
    public MovimentacaoResponse movimentar(@NotNull @Positive Long id, @NotNull @Valid MovimentacaoRequest request) {
        return movimentarInterno(id, request, false);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public MovimentacaoResponse vender(@NotNull @Positive Long id, @Positive int quantidade,
            @NotNull java.util.UUID chave) {
        return movimentarInterno(id, new MovimentacaoRequest(chave, TipoMovimentacao.SAIDA,
            quantidade, "Venda de item unitário da comanda"), false);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public MovimentacaoResponse estornarVenda(@NotNull @Positive Long movimentoId) {
        var venda = movimentos.findById(movimentoId).orElseThrow(RecursoNaoEncontradoException::new);
        if (venda.getTipo() != TipoMovimentacao.SAIDA) throw new EstoqueException("Movimento não é uma venda.");
        var chave = java.util.UUID.nameUUIDFromBytes(("estorno-venda:" + movimentoId)
            .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        return movimentarInterno(venda.getProduto().getId(), new MovimentacaoRequest(chave,
            TipoMovimentacao.AJUSTE_ENTRADA, venda.getQuantidade(), "Estorno da venda " + movimentoId), true);
    }

    private MovimentacaoResponse movimentarInterno(Long id, MovimentacaoRequest request, boolean estorno) {
        Usuario usuario = usuarios.findByEmailIgnoreCase(SecurityContextHolder.getContext().getAuthentication().getName())
                .filter(Usuario::isEnabled).orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado"));
        Produto produto = produtos.buscarParaAtualizacao(id).orElseThrow(RecursoNaoEncontradoException::new);
        String justificativa = request.justificativa().trim();
        var existente = movimentos.findByChave(request.chave());
        if (existente.isPresent()) {
            var m = existente.get();
            if (!m.getProduto().getId().equals(id) || !m.getUsuario().getId().equals(usuario.getId())
                    || m.getTipo() != request.tipo() || m.getQuantidade() != request.quantidade()
                    || !m.getJustificativa().equals(justificativa))
                throw new EstoqueException("Chave de operação já utilizada com outros dados.");
            return MovimentacaoResponse.de(m);
        }
        if (!estorno) validarAtivo(produto);
        if (request.tipo().ajuste() && justificativa.isBlank())
            throw new EstoqueException("Informe a justificativa do ajuste.");
        int anterior = produto.getSaldo();
        long posterior = (long) anterior + (request.tipo().entrada() ? (long) request.quantidade() : -((long) request.quantidade()));
        if (posterior < 0) throw new EstoqueException("Saldo insuficiente para esta saída.");
        if (posterior > Integer.MAX_VALUE) throw new EstoqueException("Quantidade excede o limite de estoque.");
        produto.alterarSaldo((int) posterior);
        produtos.saveAndFlush(produto);
        return MovimentacaoResponse.de(movimentos.saveAndFlush(new MovimentacaoEstoque(produto, usuario,
                request.chave(), request.tipo(), request.quantidade(), anterior, (int) posterior,
                clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS), justificativa)));
    }

    private void validarAtivo(Produto produto) {
        if (!produto.isAtivo()) throw new EstoqueException("Produto inativo não permite alterações de estoque.");
    }
}

