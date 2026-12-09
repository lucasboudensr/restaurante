package com.restaurant.management.repository;
import com.restaurant.management.entity.Venda;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface VendaRepository extends JpaRepository<Venda,Long>{Optional<Venda> findByChaveIdempotencia(UUID chave); org.springframework.data.domain.Page<Venda> findByOperador(String operador, org.springframework.data.domain.Pageable pageable); org.springframework.data.domain.Page<Venda> findByOperadorId(Long operadorId, org.springframework.data.domain.Pageable pageable);}
