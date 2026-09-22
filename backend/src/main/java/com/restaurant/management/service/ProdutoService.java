package com.restaurant.management.service;

import java.time.Clock;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import com.restaurant.management.dto.PaginaResponse;
import com.restaurant.management.dto.ProdutoRequest;
import com.restaurant.management.dto.ProdutoResponse;
import com.restaurant.management.entity.Categoria;
import com.restaurant.management.entity.Produto;
import com.restaurant.management.entity.Usuario;
import com.restaurant.management.exception.ConflitoException;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import com.restaurant.management.repository.CategoriaRepository;
import com.restaurant.management.repository.ProdutoRepository;
import com.restaurant.management.repository.UsuarioRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@Service
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_GERENTE')")
public class ProdutoService {
    private final ProdutoRepository produtos;
    private final CategoriaRepository categorias;
    private final UsuarioRepository usuarios;
    private final Clock clock;

    public ProdutoService(ProdutoRepository produtos, CategoriaRepository categorias, UsuarioRepository usuarios, Clock clock) {
        this.produtos = produtos;
        this.categorias = categorias;
        this.usuarios = usuarios;
        this.clock = clock;
    }

    public PaginaResponse<ProdutoResponse> listar(@NotNull @Size(max = 150) String filtro,
            @Positive Long categoriaId, Boolean ativo, @Min(0) int page, @Min(1) @Max(100) int size) {
        return PaginaResponse.de(produtos.pesquisar(filtro.trim(), categoriaId, ativo,
                PageRequest.of(page, size, Sort.by("id"))).map(ProdutoResponse::de));
    }

    public ProdutoResponse buscar(@NotNull @Positive Long id) {
        return ProdutoResponse.de(produtos.findById(id).orElseThrow(RecursoNaoEncontradoException::new));
    }

    public ProdutoResponse buscarPorCodigoBarras(@NotBlank @Size(max = 50) String codigo) {
        return ProdutoResponse.de(produtos.findByCodigoBarrasAndAtivoTrueAndCategoriaAtivoTrue(codigo.trim())
                .orElseThrow(RecursoNaoEncontradoException::new));
    }

    @Transactional
    public ProdutoResponse criar(@NotNull @Valid ProdutoRequest request) {
        String codigo = request.codigoBarras().trim();
        if (produtos.existsByCodigoBarras(codigo)) throw new ConflitoException();
        Categoria categoria = categoriaAtiva(request.categoriaId());
        Produto produto = Produto.criar(codigo, request.nome().trim(), request.preco(), categoria,
                clock.instant(), usuarioAutenticadoId());
        return ProdutoResponse.de(produtos.saveAndFlush(produto));
    }

    @Transactional
    public ProdutoResponse atualizar(@NotNull @Positive Long id, @NotNull @Valid ProdutoRequest request) {
        Produto produto = produtos.buscarParaAtualizacao(id).orElseThrow(RecursoNaoEncontradoException::new);
        String codigo = request.codigoBarras().trim();
        if (produtos.existsByCodigoBarrasAndIdNot(codigo, id)) throw new ConflitoException();
        produto.atualizar(codigo, request.nome().trim(), request.preco(), categoriaAtiva(request.categoriaId()),
                clock.instant(), usuarioAutenticadoId());
        return ProdutoResponse.de(produtos.saveAndFlush(produto));
    }

    @Transactional
    public void inativar(@NotNull @Positive Long id) {
        Produto produto = produtos.buscarParaAtualizacao(id).orElseThrow(RecursoNaoEncontradoException::new);
        produto.inativar(clock.instant(), usuarioAutenticadoId());
        produtos.saveAndFlush(produto);
    }

    private Categoria categoriaAtiva(Long id) {
        Categoria categoria = categorias.findById(id).orElseThrow(RecursoNaoEncontradoException::new);
        if (!categoria.isAtivo()) throw new ConflitoException();
        return categoria;
    }

    private Long usuarioAutenticadoId() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return usuarios.findByEmailIgnoreCase(email).filter(Usuario::isEnabled).map(Usuario::getId)
                .orElseThrow(() -> new UsernameNotFoundException("Usuário não encontrado"));
    }
}
