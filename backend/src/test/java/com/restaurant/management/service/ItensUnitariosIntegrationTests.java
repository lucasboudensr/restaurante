package com.restaurant.management.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import static org.mockito.Mockito.*;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.exception.*;
import com.restaurant.management.repository.ItemComandaRepository;

@SpringBootTest
@AutoConfigureMockMvc
class ItensUnitariosIntegrationTests {
    static final String EMAIL = "itens-sprint7@example.invalid";
    @Autowired ComandaService service;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    @Autowired PlatformTransactionManager transactions;
    @MockitoSpyBean ItemComandaRepository itens;
    @org.springframework.test.context.bean.override.mockito.MockitoBean java.time.Clock clock;
    Long usuario, produto;
    String estado;
    Long versao;
    @BeforeEach void preparar() {
        when(clock.instant()).thenReturn(java.time.Instant.parse("2026-10-01T12:00:00Z"));
        estado = jdbc.queryForObject("SELECT status FROM tb_comanda WHERE numero=98", String.class);
        versao = jdbc.queryForObject("SELECT versao FROM tb_comanda WHERE numero=98", Long.class);
        jdbc.update("UPDATE tb_comanda SET status='EM_USO' WHERE numero=98");
        usuario = jdbc.queryForObject("INSERT INTO tb_usuario(nome,email,senha) VALUES ('Operador US07',?,?) RETURNING id",
            Long.class, EMAIL, "$2a$10$abcdefghijklmnopqrstuuXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX");
        jdbc.update("INSERT INTO tb_usuario_perfil SELECT ?,id FROM tb_perfil WHERE nome='ROLE_CAIXA'", usuario);
        produto = jdbc.queryForObject("""
            INSERT INTO tb_produto(codigo_barras,nome,preco,categoria_id,saldo)
            SELECT 'sprint7-unitario','Suco US07',7.25,id,10 FROM tb_categoria WHERE nome='Bebidas' RETURNING id
            """, Long.class);
        autenticar();
    }
    @AfterEach void limpar() {
        reset(itens);
        SecurityContextHolder.clearContext();
        jdbc.update("DELETE FROM tb_item_comanda WHERE comanda_id=(SELECT id FROM tb_comanda WHERE numero=98)");
        jdbc.update("DELETE FROM tb_movimentacao_estoque WHERE produto_id=?", produto);
        jdbc.update("DELETE FROM tb_produto WHERE id=?", produto);
        jdbc.update("DELETE FROM tb_usuario_perfil WHERE usuario_id=?", usuario);
        jdbc.update("DELETE FROM tb_usuario WHERE id=?", usuario);
        jdbc.update("UPDATE tb_comanda SET status=?,versao=? WHERE numero=98", estado, versao);
    }
    void autenticar() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
            EMAIL, "", AuthorityUtils.createAuthorityList("ROLE_CAIXA")));
    }
    ItemUnitarioRequest pedido(int n) { return new ItemUnitarioRequest("sprint7-unitario", n, UUID.randomUUID()); }
    int saldo() { return jdbc.queryForObject("SELECT saldo FROM tb_produto WHERE id=?", Integer.class, produto); }
    int movimentos() { return jdbc.queryForObject("SELECT COUNT(*) FROM tb_movimentacao_estoque WHERE produto_id=?", Integer.class, produto); }
    int registros() { return jdbc.queryForObject("SELECT COUNT(*) FROM tb_item_comanda WHERE comanda_id=(SELECT id FROM tb_comanda WHERE numero=98)", Integer.class); }

    @Test void baixaEstornaUmaVezEPreservaHistoricoETotaisMistos() {
        service.lancarPeso(98, new ItemPesoRequest(500, UUID.randomUUID()));
        var pedido = pedido(3);
        var venda = service.adicionarProdutoUnitario(98, pedido);
        assertEquals("21.75", venda.subtotalUnitarios().toPlainString());
        assertEquals(venda.subtotalPeso().add(venda.subtotalUnitarios()), venda.total());
        assertEquals(7, saldo()); assertEquals(1, movimentos());
        assertEquals(venda, service.adicionarProdutoUnitario(98, pedido));
        var item = venda.itens().stream().filter(i -> i.tipo()==TipoItem.UNITARIO).findFirst().orElseThrow();
        assertNotNull(item.movimentoVendaId());
        assertEquals("SAIDA", jdbc.queryForObject("SELECT tipo FROM tb_movimentacao_estoque WHERE id=?", String.class, item.movimentoVendaId()));
        jdbc.update("UPDATE tb_produto SET ativo=false WHERE id=?", produto);
        var cancelado = service.cancelarItem(98, item.id(), new CancelarItemRequest("Pedido incorreto"));
        assertEquals(10, saldo()); assertEquals(2, movimentos()); assertEquals(2, registros());
        var historico = cancelado.itens().stream().filter(i -> i.id().equals(item.id())).findFirst().orElseThrow();
        assertEquals(StatusItem.CANCELADO, historico.status()); assertNotNull(historico.dataCancelamento());
        assertEquals("Pedido incorreto", historico.justificativa()); assertNotNull(historico.movimentoEstornoId());
        assertEquals(cancelado.subtotalPeso(), cancelado.total());
        assertEquals(cancelado, service.cancelarItem(98,item.id(),new CancelarItemRequest("Repetição")));
        assertEquals(2,movimentos()); assertEquals(10,saldo());
        var peso = cancelado.itens().stream().filter(i -> i.tipo()==TipoItem.PESO).findFirst().orElseThrow();
        var vazio = service.cancelarItem(98,peso.id(),new CancelarItemRequest("Pesagem incorreta"));
        assertEquals(0,vazio.total().signum()); assertEquals(2,movimentos());
    }
    @Test void recusaProdutoInexistenteInativoSaldoInsuficienteEComandaForaDeUso() {
        assertThrows(RecursoNaoEncontradoException.class, () -> service.adicionarProdutoUnitario(98,new ItemUnitarioRequest("inexistente",1,UUID.randomUUID())));
        assertThrows(EstoqueException.class, () -> service.adicionarProdutoUnitario(98,pedido(11)));
        jdbc.update("UPDATE tb_produto SET ativo=false WHERE id=?",produto);
        assertThrows(EstoqueException.class, () -> service.adicionarProdutoUnitario(98,pedido(1)));
        jdbc.update("UPDATE tb_produto SET ativo=true WHERE id=?",produto);
        for (var estado : List.of("LIVRE","BLOQUEADA")) {
            jdbc.update("UPDATE tb_comanda SET status=? WHERE numero=98",estado);
            assertThrows(ComandaConflitoException.class, () -> service.adicionarProdutoUnitario(98,pedido(1)));
        }
        assertEquals(0,registros()); assertEquals(0,movimentos()); assertEquals(10,saldo());
    }
    @Test void chaveNaoPodeSerReusadaComQuantidadeDiferenteOuParaPesagem() {
        var p=pedido(1); service.adicionarProdutoUnitario(98,p);
        assertThrows(ComandaConflitoException.class, () -> service.adicionarProdutoUnitario(98,new ItemUnitarioRequest(p.codigoBarras(),2,p.chaveIdempotencia())));
        assertThrows(ComandaConflitoException.class, () -> service.lancarPeso(98,new ItemPesoRequest(100,p.chaveIdempotencia())));
        assertEquals(9,saldo()); assertEquals(1,registros());
    }
    @Test void falhaNaGravacaoDoItemReverteBaixaEMovimento() {
        doThrow(new org.springframework.dao.DataIntegrityViolationException("Falha simulada"))
            .when(itens).saveAndFlush(any(ItemComanda.class));
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> service.adicionarProdutoUnitario(98,pedido(2)));
        assertEquals(10,saldo()); assertEquals(0,movimentos()); assertEquals(0,registros());
    }
    @Test void falhaNoCancelamentoReverteEstorno() {
        var venda=service.adicionarProdutoUnitario(98,pedido(2));
        doThrow(new org.springframework.dao.DataIntegrityViolationException("Falha simulada"))
            .when(itens).saveAndFlush(any(ItemComanda.class));
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () -> service.cancelarItem(98,venda.itens().getFirst().id(),new CancelarItemRequest("Erro")));
        assertEquals(8,saldo()); assertEquals(1,movimentos());
        assertEquals(StatusItem.ATIVO,service.obterExtratoComanda(98).itens().getFirst().status());
    }
    @Test void cancelamentosConcorrentesEstornamSomenteUmaVez() throws Exception {
        var id=service.adicionarProdutoUnitario(98,pedido(2)).itens().getFirst().id();
        CountDownLatch iniciar=new CountDownLatch(1);
        try (var executor=Executors.newFixedThreadPool(2)) {
            Callable<ComandaExtratoResponse> tarefa=()->{autenticar();try {
                assertTrue(iniciar.await(10,TimeUnit.SECONDS));
                return service.cancelarItem(98,id,new CancelarItemRequest("Erro"));
            } finally {SecurityContextHolder.clearContext();}};
            var a=executor.submit(tarefa);var b=executor.submit(tarefa);iniciar.countDown();
            assertEquals(a.get(15,TimeUnit.SECONDS),b.get(15,TimeUnit.SECONDS));
        }
        assertEquals(10,saldo());assertEquals(2,movimentos());assertEquals(1,registros());
    }
    @Test void vendasConcorrentesNaoGeramSaldoNegativo() throws Exception {
        CountDownLatch iniciar=new CountDownLatch(1);
        try(var executor=Executors.newFixedThreadPool(2)) {
            Callable<Boolean> tarefa=()->{autenticar();try{assertTrue(iniciar.await(10,TimeUnit.SECONDS));
                service.adicionarProdutoUnitario(98,pedido(7));return true;
            }catch(EstoqueException e){return false;}finally{SecurityContextHolder.clearContext();}};
            var a=executor.submit(tarefa);var b=executor.submit(tarefa);iniciar.countDown();
            assertNotEquals(a.get(15,TimeUnit.SECONDS),b.get(15,TimeUnit.SECONDS));
        }
        assertEquals(3,saldo());assertEquals(1,movimentos());assertEquals(1,registros());
    }
    @Test void validaEntradasEPerfisNaApi() throws Exception {
        String url="/api/v1/comandas/98/itens/unitarios";
        String valido="""
            {"codigoBarras":"sprint7-unitario","quantidade":2,"chaveIdempotencia":"%s"}
            """.formatted(UUID.randomUUID());
        SecurityContextHolder.clearContext();
        mvc.perform(post(url).contentType(APPLICATION_JSON).content(valido)).andExpect(status().isUnauthorized());
        mvc.perform(post(url).with(user(EMAIL).roles("BALANCA")).contentType(APPLICATION_JSON).content(valido)).andExpect(status().isForbidden());
        for (String n : List.of("0","-1","1.5","2147483648","null")) {
            mvc.perform(post(url).with(user(EMAIL).roles("CAIXA")).contentType(APPLICATION_JSON)
                .content(valido.replace("\"quantidade\":2","\"quantidade\":"+n))).andExpect(status().isBadRequest());
        }
        mvc.perform(post(url).with(user(EMAIL).roles("CAIXA")).contentType(APPLICATION_JSON).content(valido))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.total").value("14.50"));
        autenticar();
        var id=service.obterExtratoComanda(98).itens().getFirst().id();
        mvc.perform(patch("/api/v1/comandas/98/itens/{id}/cancelar",id).with(user(EMAIL).roles("BALANCA"))
            .contentType(APPLICATION_JSON).content("{\"justificativa\":\"Erro\"}")).andExpect(status().isForbidden());
        mvc.perform(patch("/api/v1/comandas/98/itens/{id}/cancelar",id).with(user(EMAIL).roles("CAIXA"))
            .contentType(APPLICATION_JSON).content("{\"justificativa\":\" \"}")).andExpect(status().isBadRequest());
        mvc.perform(patch("/api/v1/comandas/99/itens/{id}/cancelar",id).with(user(EMAIL).roles("CAIXA"))
            .contentType(APPLICATION_JSON).content("{\"justificativa\":\"Erro\"}")).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/comandas/98/extrato").with(user(EMAIL).roles("BALANCA")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.itens[0].status").value("ATIVO"));
    }
}
