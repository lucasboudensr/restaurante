package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import java.time.Instant;
import jakarta.persistence.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import com.restaurant.management.entity.*;

@SpringBootTest
class ComandaConcurrencyIntegrationTests {
    @Autowired EntityManagerFactory factory;
    @Autowired JdbcTemplate jdbc;

    @Test void duasTransacoesSobrepostasNaoSobrescrevemDados() {
        Long id = jdbc.queryForObject("SELECT id FROM tb_comanda WHERE numero=100", Long.class);
        EntityManager primeira = factory.createEntityManager();
        EntityManager segunda = factory.createEntityManager();
        Comanda original = null;
        try {
            primeira.getTransaction().begin();
            segunda.getTransaction().begin();
            original = primeira.find(Comanda.class, id);
            Comanda obsoleta = segunda.find(Comanda.class, id);
            StatusComanda destino = original.getStatus() == StatusComanda.LIVRE
                    ? StatusComanda.BLOQUEADA : StatusComanda.LIVRE;
            // Ambas leram a mesma versão antes de qualquer gravação.
            assertEquals(original.getVersao(), obsoleta.getVersao());
            primeira.detach(original);
            Comanda atual = primeira.find(Comanda.class, id);
            atual.alterarStatus(destino, Instant.parse("2026-09-25T12:00:00Z"));
            primeira.getTransaction().commit();
            obsoleta.alterarStatus(StatusComanda.EM_USO, Instant.parse("2026-09-25T12:00:01Z"));
            assertThrows(OptimisticLockException.class, segunda::flush);
            segunda.getTransaction().rollback();
            assertEquals(destino.name(), jdbc.queryForObject("SELECT status FROM tb_comanda WHERE id=?", String.class, id));
            assertEquals(original.getVersao() + 1, jdbc.queryForObject("SELECT versao FROM tb_comanda WHERE id=?", Long.class, id));
        } finally {
            if (primeira.getTransaction().isActive()) primeira.getTransaction().rollback();
            if (segunda.getTransaction().isActive()) segunda.getTransaction().rollback();
            primeira.close();
            segunda.close();
            if (original != null) jdbc.update(
                "UPDATE tb_comanda SET status=?, versao=?, data_atualizacao=? WHERE id=?",
                original.getStatus().name(), original.getVersao(),
                java.sql.Timestamp.from(original.getDataAtualizacao()), id);
        }
    }
}
