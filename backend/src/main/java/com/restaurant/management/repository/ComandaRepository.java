package com.restaurant.management.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.restaurant.management.entity.Comanda;

public interface ComandaRepository extends JpaRepository<Comanda, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT c FROM Comanda c WHERE c.numero = :numero")
    java.util.Optional<Comanda> buscarPorNumeroParaAtualizacao(Integer numero);
    List<Comanda> findAllByOrderByNumeroAsc();
}
