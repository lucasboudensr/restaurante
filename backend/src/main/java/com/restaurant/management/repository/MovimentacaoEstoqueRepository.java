package com.restaurant.management.repository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import com.restaurant.management.entity.MovimentacaoEstoque;
public interface MovimentacaoEstoqueRepository extends JpaRepository<MovimentacaoEstoque, Long> {
 Optional<MovimentacaoEstoque> findByChave(UUID chave);
 @EntityGraph(attributePaths = "usuario")
 Page<MovimentacaoEstoque> findByProdutoId(Long produtoId, Pageable pageable);
}
