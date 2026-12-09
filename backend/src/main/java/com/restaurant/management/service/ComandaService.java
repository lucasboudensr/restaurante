package com.restaurant.management.service;

import com.restaurant.management.dto.ComandaExtratoResponse;
import com.restaurant.management.dto.ItemUnitarioRequest;
import com.restaurant.management.dto.CancelarItemRequest;
import com.restaurant.management.dto.ItemComandaResponse;
import com.restaurant.management.entity.TipoItem;
import com.restaurant.management.entity.StatusItem;
import com.restaurant.management.repository.ProdutoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import com.restaurant.management.dto.ItemPesoRequest;
import com.restaurant.management.dto.ItemPesoResponse;
import com.restaurant.management.entity.ItemComanda;
import com.restaurant.management.repository.ItemComandaRepository;
import com.restaurant.management.repository.ParametroSistemaRepository;
import java.time.Clock;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import com.restaurant.management.dto.ComandaResponse;
import com.restaurant.management.entity.Comanda;
import com.restaurant.management.entity.StatusComanda;
import com.restaurant.management.exception.ComandaConflitoException;
import org.springframework.dao.OptimisticLockingFailureException;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import com.restaurant.management.repository.ComandaRepository;
import jakarta.validation.constraints.*;

@Service
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA', 'BALANCA')")
public class ComandaService {
    private final ComandaRepository comandas;
    private final Clock clock;
    private final ItemComandaRepository itens;
    private final ParametroSistemaRepository parametros;
    private EstoqueService estoque;
    private ProdutoRepository produtos;
    @Autowired
    public ComandaService(ComandaRepository comandas, Clock clock, ItemComandaRepository itens,
            ParametroSistemaRepository parametros, EstoqueService estoque,
            ProdutoRepository produtos) {
        this(comandas, clock, itens, parametros);
        this.estoque = estoque; this.produtos = produtos;
    }
    public ComandaService(ComandaRepository comandas, Clock clock,
            ItemComandaRepository itens,
            ParametroSistemaRepository parametros) {
        this.comandas = comandas;
        this.clock = clock;
        this.itens = itens;
        this.parametros = parametros;
    }
    public ComandaService(ComandaRepository comandas, Clock clock) {
        this(comandas, clock, null, null);
    }
    public BigDecimal precoKgPesagem() {
        return parametros.findByChave("PRECO_KG_REFEICAO")
            .orElseThrow(RecursoNaoEncontradoException::new).getValor();
    }
    @Transactional
    public ItemPesoResponse lancarPeso(@NotNull @Positive Integer numero,
            @NotNull @jakarta.validation.Valid ItemPesoRequest request) {
        if (request.pesoEmGramas() == null || request.pesoEmGramas() <= 0 || request.chaveIdempotencia() == null)
            throw new IllegalArgumentException();
        Comanda comanda = comandas.buscarPorNumeroParaAtualizacao(numero)
            .orElseThrow(RecursoNaoEncontradoException::new);
        String operador = SecurityContextHolder.getContext()
            .getAuthentication().getName();
        var anterior = itens.findByChaveIdempotencia(request.chaveIdempotencia());
        if (anterior.isPresent()) {
            var item = anterior.get();
            if (item.getTipo() != TipoItem.PESO || !item.getComanda().getId().equals(comanda.getId())
                    || !item.getPesoEmGramas().equals(request.pesoEmGramas())
                    || !item.getOperador().equals(operador)) throw new ComandaConflitoException();
            return ItemPesoResponse.de(item);
        }
        if (comanda.getStatus() == StatusComanda.BLOQUEADA) throw new ComandaConflitoException();
        var preco = parametros.buscarParaAtualizacao("PRECO_KG_REFEICAO")
            .orElseThrow(RecursoNaoEncontradoException::new).getValor();
        var valor = BigDecimal.valueOf(request.pesoEmGramas()).movePointLeft(3)
            .multiply(preco).setScale(2, RoundingMode.HALF_UP);
        var agora = clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        comanda.alterarStatus(StatusComanda.EM_USO, agora);
        comandas.saveAndFlush(comanda);
        var item = new ItemComanda(comanda, request.pesoEmGramas(),
            preco, valor, request.chaveIdempotencia(), operador, agora);
        return ItemPesoResponse.de(itens.saveAndFlush(item));
    }
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaExtratoResponse adicionarProdutoUnitario(
            @NotNull @Positive Integer numero,
            @NotNull @jakarta.validation.Valid ItemUnitarioRequest request) {
        var comanda = comandas.buscarPorNumeroParaAtualizacao(numero)
            .orElseThrow(RecursoNaoEncontradoException::new);
        var operador = SecurityContextHolder.getContext().getAuthentication().getName();
        var anterior = itens.findByChaveIdempotencia(request.chaveIdempotencia());
        if (anterior.isPresent()) {
            var i = anterior.get();
            if (i.getTipo() != TipoItem.UNITARIO
                    || !i.getComanda().getId().equals(comanda.getId())
                    || !i.getCodigoBarras().equals(request.codigoBarras().trim())
                    || !i.getQuantidade().equals(request.quantidade()) || !i.getOperador().equals(operador))
                throw new ComandaConflitoException();
            return extrato(comanda);
        }
        if (comanda.getStatus() != StatusComanda.EM_USO) throw new ComandaConflitoException();
        var produto = produtos.buscarPorCodigoParaAtualizacao(request.codigoBarras().trim())
            .orElseThrow(RecursoNaoEncontradoException::new);
        if (!produto.isAtivo() || !produto.getCategoria().isAtivo())
            throw new com.restaurant.management.exception.EstoqueException("Produto inativo não permite venda.");
        var chave = java.util.UUID.nameUUIDFromBytes(("venda-item:" + request.chaveIdempotencia())
            .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        var movimento = estoque.vender(produto.getId(), request.quantidade(), chave);
        itens.saveAndFlush(new ItemComanda(comanda, produto, request.quantidade(), request.chaveIdempotencia(),
            operador, clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS), movimento.id()));
        return extrato(comanda);
    }

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaExtratoResponse cancelarItem(@NotNull @Positive Integer numero,
            @NotNull @Positive Long itemId,
            @NotNull @jakarta.validation.Valid CancelarItemRequest request) {
        var comanda = comandas.buscarPorNumeroParaAtualizacao(numero)
            .orElseThrow(RecursoNaoEncontradoException::new);
        var item = itens.findById(itemId).filter(i -> i.getComanda().getId().equals(comanda.getId()))
            .orElseThrow(RecursoNaoEncontradoException::new);
        if (item.isFinalizado()) throw new ComandaConflitoException();
        if (item.getStatus() == StatusItem.CANCELADO) return extrato(comanda);
        if (comanda.getStatus() != StatusComanda.EM_USO) throw new ComandaConflitoException();
        Long estorno = item.getTipo() == TipoItem.UNITARIO
            ? estoque.estornarVenda(item.getMovimentoVendaId()).id() : null;
        item.cancelar(request.justificativa().trim(), SecurityContextHolder.getContext().getAuthentication().getName(),
            clock.instant().truncatedTo(java.time.temporal.ChronoUnit.MICROS), estorno);
        itens.saveAndFlush(item);
        return extrato(comanda);
    }

    @Transactional
    public ComandaExtratoResponse obterExtratoComanda(@NotNull @Positive Integer numero) {
        return extrato(comandas.buscarPorNumeroParaAtualizacao(numero).orElseThrow(RecursoNaoEncontradoException::new));
    }

    private ComandaExtratoResponse extrato(Comanda comanda) {
        var lista = itens.findByComandaIdOrderByDataLancamentoAscIdAsc(comanda.getId());
        var peso = BigDecimal.ZERO.setScale(2);
        var unitarios = BigDecimal.ZERO.setScale(2);
        for (var item : lista) {
            if (item.getStatus() != StatusItem.ATIVO) continue;
            if (item.getTipo() == TipoItem.PESO) peso = peso.add(item.getValor());
            else unitarios = unitarios.add(item.getValor());
        }
        return new ComandaExtratoResponse(ComandaResponse.de(comanda),
            lista.stream().map(ItemComandaResponse::de).toList(),
            peso, unitarios, peso.add(unitarios));
    }

    public List<ComandaResponse> listar() {
        return comandas.findAllByOrderByNumeroAsc().stream().map(ComandaResponse::de).toList();
    }
    public ComandaResponse buscar(@NotNull @Positive Long id) {
        return ComandaResponse.de(encontrar(id));
    }
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse bloquear(@NotNull @Positive Long id, @NotNull @PositiveOrZero Long versao) {
        return transicionar(id, versao, StatusComanda.LIVRE, StatusComanda.BLOQUEADA);
    }
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse desbloquear(@NotNull @Positive Long id, @NotNull @PositiveOrZero Long versao) {
        return transicionar(id, versao, StatusComanda.BLOQUEADA, StatusComanda.LIVRE);
    }
    // Transicao reutilizavel por integracoes internas.
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA', 'BALANCA')")
    public ComandaResponse iniciarUso(@NotNull @Positive Long id, @NotNull @PositiveOrZero Long versao) {
        return transicionar(id, versao, StatusComanda.LIVRE, StatusComanda.EM_USO);
    }
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN', 'GERENTE', 'CAIXA')")
    public ComandaResponse encerrarUso(@NotNull @Positive Long id, @NotNull @PositiveOrZero Long versao) {
        List<ItemComanda> cancelados = List.of();
        if (itens != null) {
            var atual = encontrar(id);
            comandas.buscarPorNumeroParaAtualizacao(atual.getNumero())
                .orElseThrow(RecursoNaoEncontradoException::new);
            cancelados = itens.findByComandaIdOrderByDataLancamentoAscIdAsc(id);
            if (cancelados.stream().anyMatch(item -> item.getStatus() == StatusItem.ATIVO)) {
                throw new ComandaConflitoException();
            }
        }
        var liberada = transicionar(id, versao, StatusComanda.EM_USO, StatusComanda.LIVRE);
        var agora = clock.instant();
        cancelados.forEach(item -> item.encerrarSemVenda(agora));
        return liberada;
    }
    private ComandaResponse transicionar(Long id, Long versao, StatusComanda origem, StatusComanda destino) {
        Comanda comanda = encontrar(id);
        if (!comanda.getVersao().equals(versao) || comanda.getStatus() != origem) {
            throw new ComandaConflitoException();
        }
        comanda.alterarStatus(destino, clock.instant());
        try {
            return ComandaResponse.de(comandas.saveAndFlush(comanda));
        } catch (OptimisticLockingFailureException exception) {
            throw new ComandaConflitoException();
        }
    }
    private Comanda encontrar(Long id) {
        return comandas.findById(id).orElseThrow(RecursoNaoEncontradoException::new);
    }
}
