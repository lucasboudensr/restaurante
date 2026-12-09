package com.restaurant.management.service;

import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.RelatorioRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest @Transactional @WithMockUser(roles="ADMIN")
class RelatorioDadosIntegrationTests {
    @Autowired ComandaService comandas;
    @Autowired VendaService vendas;
    @Autowired RelatorioRepository repository;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Test @WithMockUser(username="relatorio-ranking@example.invalid", roles="ADMIN")
    void rankingOrdenaQuantidadesEIgnoraCancelados() {
        jdbc.update("INSERT INTO tb_usuario(nome,email,senha) VALUES ('Teste relatorio','relatorio-ranking@example.invalid',?)",
            "$2a$10$abcdefghijklmnopqrstuuXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX");
        Long primeiro = produto("relatorio-a", "Agua historica");
        Long segundo = produto("relatorio-b", "Suco historico");
        comandas.lancarPeso(95, new ItemPesoRequest(100, UUID.randomUUID()));
        comandas.adicionarProdutoUnitario(95, new ItemUnitarioRequest("relatorio-a", 2, UUID.randomUUID()));
        comandas.adicionarProdutoUnitario(95, new ItemUnitarioRequest("relatorio-b", 3, UUID.randomUUID()));
        var comCancelado = comandas.adicionarProdutoUnitario(95, new ItemUnitarioRequest("relatorio-a", 8, UUID.randomUUID()));
        var cancelar = comCancelado.itens().stream().filter(i -> i.quantidade()!=null && i.quantidade()==8).findFirst().orElseThrow();
        var extrato = comandas.cancelarItem(95, cancelar.id(), new CancelarItemRequest("Teste cancelamento"));
        var venda = vendas.finalizar(new FinalizarVendaRequest(95, UUID.randomUUID(), extrato.comanda().versao(),
            extrato.itens().stream().filter(i -> i.status()==StatusItem.ATIVO).map(ItemComandaResponse::id).toList(),
            List.of(new FinalizarVendaRequest.Pagamento(FormaPagamento.PIX, extrato.total()))));
        var de = Instant.parse("2001-03-01T03:00:00Z");
        jdbc.update("UPDATE tb_venda SET data_finalizacao=? WHERE id=?", java.sql.Timestamp.from(de), venda.id());
        jdbc.update("UPDATE tb_produto SET nome='Nome atual alterado' WHERE id=?", segundo);
        var ranking = repository.produtos(de, de.plusSeconds(86400));
        assertEquals(2, ranking.size());
        assertEquals(segundo.longValue(), ranking.get(0).produtoId());
        assertEquals(3, ranking.get(0).quantidade());
        assertEquals("Suco historico", ranking.get(0).descricao());
        assertEquals(primeiro.longValue(), ranking.get(1).produtoId());
        assertEquals(2, ranking.get(1).quantidade());
        assertEquals(0, new BigDecimal("10.00").compareTo(ranking.get(1).valor()));
    }
    private Long produto(String codigo, String nome) {
        return jdbc.queryForObject("""
            INSERT INTO tb_produto(codigo_barras,nome,preco,categoria_id,saldo)
            SELECT ?,?,5.00,id,20 FROM tb_categoria WHERE nome='Bebidas' RETURNING id
            """, Long.class, codigo, nome);
    }
    @Test void pagamentosEmDinheiroDuplicadosDescontamTrocoUmaVezEPesoNaoFinalizadoNaoConta() {
        // Fixed historical interval isolates the scenario from other persisted test records.
        var de = Instant.parse("2001-02-01T03:00:00Z");
        var ate = Instant.parse("2001-02-02T03:00:00Z");
        comandas.lancarPeso(96, new ItemPesoRequest(500, UUID.randomUUID()));
        var extrato = comandas.obterExtratoComanda(96);
        var venda = vendas.finalizar(new FinalizarVendaRequest(96, UUID.randomUUID(), extrato.comanda().versao(),
            extrato.itens().stream().map(ItemComandaResponse::id).toList(), List.of(
                new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO, extrato.total()),
                new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO, BigDecimal.TEN))));
        jdbc.update("UPDATE tb_venda SET data_finalizacao=? WHERE id=?", java.sql.Timestamp.from(de), venda.id());
        comandas.lancarPeso(96, new ItemPesoRequest(100, UUID.randomUUID()));
        var dias = repository.dias(de, ate);
        assertEquals(1, dias.size());
        assertEquals(1, dias.getFirst().clientesAtendidos());
        assertEquals(0, extrato.total().compareTo(dias.getFirst().faturamento()));
        assertEquals(0, new BigDecimal("500").compareTo(repository.gramas(de, ate)));
        var pagamentos = repository.pagamentos(de, ate);
        assertEquals(1, pagamentos.size());
        assertEquals(0, extrato.total().compareTo(pagamentos.getFirst().valor()));
        assertTrue(repository.dias(ate, ate.plusSeconds(86400)).isEmpty());
    }
}
