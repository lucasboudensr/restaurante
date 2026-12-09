package com.restaurant.management.repository;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import com.restaurant.management.entity.ItemComanda;

public interface ItemComandaRepository extends JpaRepository<ItemComanda, Long> {
    java.util.List<ItemComanda> findByVendaIdOrderByIdAsc(Long vendaId);
    @org.springframework.data.jpa.repository.Query("SELECT i FROM ItemComanda i WHERE i.comanda.id = :comandaId AND i.venda IS NULL AND i.dataEncerramento IS NULL ORDER BY i.dataLancamento, i.id")
    java.util.List<ItemComanda> findByComandaIdOrderByDataLancamentoAscIdAsc(Long comandaId);
    Optional<ItemComanda> findByChaveIdempotencia(UUID chave);
}
