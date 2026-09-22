package com.restaurant.management.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import com.restaurant.management.entity.ParametroSistema;
import jakarta.persistence.LockModeType;

public interface ParametroSistemaRepository extends JpaRepository<ParametroSistema, Long> {
    Optional<ParametroSistema> findByChave(String chave);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM ParametroSistema p WHERE p.chave = :chave")
    Optional<ParametroSistema> buscarParaAtualizacao(String chave);
}
