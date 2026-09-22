package com.restaurant.management.service;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.dto.CategoriaResponse;
import com.restaurant.management.repository.CategoriaRepository;

@Service
@Transactional(readOnly = true)
@PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_GERENTE')")
public class CategoriaService {
    private final CategoriaRepository categorias;

    public CategoriaService(CategoriaRepository categorias) {
        this.categorias = categorias;
    }

    public List<CategoriaResponse> listar() {
        return categorias.findAllByOrderByNomeAscIdAsc().stream().map(CategoriaResponse::de).toList();
    }
}
