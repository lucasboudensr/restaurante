package com.restaurant.management.repository;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import com.restaurant.management.entity.Produto;
import jakarta.persistence.LockModeType;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {
    @Query("""
      SELECT p FROM Produto p WHERE
       (:filtro = '' OR LOCATE(LOWER(:filtro), LOWER(p.nome)) > 0
        OR LOCATE(LOWER(:filtro), LOWER(p.codigoBarras)) > 0)
       AND (:ativo IS NULL OR p.ativo = :ativo)
       AND (:baixo = false OR p.saldo < p.estoqueMinimo)
      """)
    Page<Produto> pesquisarEstoque(String filtro, Boolean ativo, boolean baixo, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "categoria")
    Optional<Produto> findById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Produto p WHERE p.codigoBarras = :codigo")
    Optional<Produto> buscarPorCodigoParaAtualizacao(String codigo);

    boolean existsByCodigoBarras(String codigoBarras);
    boolean existsByCodigoBarrasAndIdNot(String codigoBarras, Long id);

    @EntityGraph(attributePaths = "categoria")
    Optional<Produto> findByCodigoBarrasAndAtivoTrueAndCategoriaAtivoTrue(String codigoBarras);

    @EntityGraph(attributePaths = "categoria")
    @Query("""
            SELECT p FROM Produto p
            WHERE (:filtro = '' OR LOCATE(LOWER(:filtro), LOWER(p.nome)) > 0
                OR LOCATE(LOWER(:filtro), LOWER(p.codigoBarras)) > 0)
              AND (:categoriaId IS NULL OR p.categoria.id = :categoriaId)
              AND (:ativo IS NULL OR p.ativo = :ativo)
            """)
    Page<Produto> pesquisar(String filtro, Long categoriaId, Boolean ativo, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Produto p WHERE p.id = :id")
    Optional<Produto> buscarParaAtualizacao(Long id);
}
