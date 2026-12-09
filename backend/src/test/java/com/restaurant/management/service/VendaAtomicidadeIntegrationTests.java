package com.restaurant.management.service;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import java.math.BigDecimal;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.jdbc.core.JdbcTemplate;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
@SpringBootTest @WithMockUser(username="fechamento",roles="CAIXA")
class VendaAtomicidadeIntegrationTests {
 @Autowired VendaService vendas;
 @Autowired ComandaService comandas;
 @Autowired JdbcTemplate jdbc;
 @Autowired PlatformTransactionManager manager;
 FinalizarVendaRequest preparar(){
 comandas.lancarPeso(96,new ItemPesoRequest(500,UUID.randomUUID()));
 var e=comandas.obterExtratoComanda(96);
 return new FinalizarVendaRequest(96,UUID.randomUUID(),e.comanda().versao(),e.itens().stream().filter(i->i.status()==StatusItem.ATIVO).map(ItemComandaResponse::id).toList(),List.of(new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO,e.total().add(BigDecimal.TEN))));
 }
 @Test void validaTriggersEReverteFalhaAposTodasAsGravacoes(){
 var tx=new TransactionTemplate(manager);
 long antes=jdbc.queryForObject("select count(*) from tb_venda",Long.class);
 assertThrows(IllegalStateException.class,()->tx.executeWithoutResult(t->{
 var r=preparar();var v=vendas.finalizar(r);
 jdbc.execute("SET CONSTRAINTS ALL IMMEDIATE");
 assertEquals(1,jdbc.queryForObject("select count(*) from tb_pagamento_venda where venda_id=?",Integer.class,v.id()));
 assertEquals("LIVRE",jdbc.queryForObject("select status from tb_comanda where numero=96",String.class));
 throw new IllegalStateException("falha simulada apos persistencia");
 }));
 assertEquals(antes,jdbc.queryForObject("select count(*) from tb_venda",Long.class));
 }
 @Test void commitRejeitaVendaSemPagamentos(){
 var tx=new TransactionTemplate(manager);
 long antes=jdbc.queryForObject("select count(*) from tb_venda",Long.class);
 assertThrows(RuntimeException.class,()->tx.executeWithoutResult(t->jdbc.update("insert into tb_venda(comanda_id,chave_idempotencia,operador,data_finalizacao,versao_comanda,total,total_pago,troco) select id,?,'teste',TIMESTAMPTZ '2026-10-30 12:00:00+00',versao,10,10,0 from tb_comanda where numero=96",UUID.randomUUID())));
 assertEquals(antes,jdbc.queryForObject("select count(*) from tb_venda",Long.class));
 }
 @Test void finalizacoesConcorrentesConfirmamUmaUnicaVenda() throws Exception {
 var original=jdbc.queryForMap("select status,versao,data_atualizacao from tb_comanda where numero=96");
 FinalizarVendaRequest r=preparar();
 var inicio=new CountDownLatch(1);
 try(var executor=Executors.newFixedThreadPool(2)){
 Callable<Long> chamada=()->{SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("fechamento","",AuthorityUtils.createAuthorityList("ROLE_CAIXA")));try{inicio.await();return vendas.finalizar(r).id();}finally{SecurityContextHolder.clearContext();}};
 var a=executor.submit(chamada);var b=executor.submit(chamada);inicio.countDown();
 assertEquals(a.get(20,TimeUnit.SECONDS),b.get(20,TimeUnit.SECONDS));
 assertEquals(1,jdbc.queryForObject("select count(*) from tb_venda where chave_idempotencia=?",Integer.class,r.chaveIdempotencia()));
 assertEquals("LIVRE",jdbc.queryForObject("select status from tb_comanda where numero=96",String.class));
 }finally{
 new TransactionTemplate(manager).executeWithoutResult(t->{
 for(Long id:r.itensIds())jdbc.update("delete from tb_item_comanda where id=?",id);
 jdbc.update("delete from tb_pagamento_venda where venda_id in (select id from tb_venda where chave_idempotencia=?)",r.chaveIdempotencia());
 jdbc.update("delete from tb_venda where chave_idempotencia=?",r.chaveIdempotencia());
 jdbc.update("update tb_comanda set status=?,versao=?,data_atualizacao=? where numero=96",original.get("status"),original.get("versao"),original.get("data_atualizacao"));
 });
 }
 }
}