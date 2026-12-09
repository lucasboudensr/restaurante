package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import java.util.UUID;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import com.restaurant.management.dto.ItemPesoRequest;

@SpringBootTest
class PesagemTransacaoIntegrationTests {
    @Autowired ComandaService service;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlatformTransactionManager transactionManager;

    void autenticar() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            "operador", "", AuthorityUtils.createAuthorityList("ROLE_BALANCA")));
    }
    void lancarComRollback(UUID chave, CountDownLatch gravou, CountDownLatch liberar) {
        autenticar();
        try {
            new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
                service.lancarPeso(42, new ItemPesoRequest(500, chave));
                gravou.countDown();
                try {
                    if (!liberar.await(10, TimeUnit.SECONDS)) throw new AssertionError("Transação não liberada");
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt(); throw new AssertionError(e);
                }
                tx.setRollbackOnly();
            });
        } finally { SecurityContextHolder.clearContext(); }
    }
    @Test void serializaPesagensDaMesmaComandaEReverteItemEEstadoJuntos() throws Exception {
        String estado = jdbc.queryForObject("SELECT status FROM tb_comanda WHERE numero=42", String.class);
        Long versao = jdbc.queryForObject("SELECT versao FROM tb_comanda WHERE numero=42", Long.class);
        UUID primeiraChave = UUID.randomUUID(), segundaChave = UUID.randomUUID();
        CountDownLatch gravou = new CountDownLatch(1), liberar = new CountDownLatch(1), iniciouSegunda = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var primeira = executor.submit(() -> lancarComRollback(primeiraChave, gravou, liberar));
            try {
                assertTrue(gravou.await(10, TimeUnit.SECONDS));
                var segunda = executor.submit(() -> {
                    iniciouSegunda.countDown();
                    lancarComRollback(segundaChave, new CountDownLatch(0), new CountDownLatch(0));
                });
                assertTrue(iniciouSegunda.await(10, TimeUnit.SECONDS));
                assertThrows(TimeoutException.class, () -> segunda.get(200, TimeUnit.MILLISECONDS));
                liberar.countDown();
                primeira.get(10, TimeUnit.SECONDS);
                segunda.get(10, TimeUnit.SECONDS);
            } finally { liberar.countDown(); }
        }
        assertEquals(estado, jdbc.queryForObject("SELECT status FROM tb_comanda WHERE numero=42", String.class));
        assertEquals(versao, jdbc.queryForObject("SELECT versao FROM tb_comanda WHERE numero=42", Long.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM tb_item_comanda WHERE chave_idempotencia IN (?, ?)",
            Integer.class, primeiraChave, segundaChave));
    }
}
