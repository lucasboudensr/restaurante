package com.restaurant.management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.restaurant.management.entity.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    @EntityGraph(attributePaths = "perfis")
    Optional<Usuario> findByEmailIgnoreCase(String email);

    @Query("""
            SELECT u FROM Usuario u
            WHERE LOCATE(LOWER(:filtro), LOWER(u.nome)) > 0
               OR LOCATE(LOWER(:filtro), LOWER(u.email)) > 0
            """)
    Page<Usuario> pesquisar(String filtro, Pageable pageable);
}
