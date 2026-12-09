package com.restaurant.management.service;
import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.*;
import com.restaurant.management.exception.VendaException;
@SpringBootTest @WithMockUser(username="caixa-teste",roles="CAIXA")
class VendaFluxoIntegrationTests {
 @Autowired ComandaService comandas;
 @Autowired VendaService vendas;
 @Autowired VendaRepository repository;
 @Autowired PlatformTransactionManager manager;
 @Test void dinheiroMistoInsuficienciaIdempotenciaENovoUso(){
 new TransactionTemplate(manager).executeWithoutResult(tx->{
  tx.setRollbackOnly();
  comandas.lancarPeso(98,new ItemPesoRequest(500,UUID.randomUUID()));
  var e=comandas.obterExtratoComanda(98);
  var ids=e.itens().stream().filter(i->i.status()==StatusItem.ATIVO).map(ItemComandaResponse::id).toList();
  var r=new FinalizarVendaRequest(98,UUID.randomUUID(),e.comanda().versao(),ids,List.of(
   new FinalizarVendaRequest.Pagamento(FormaPagamento.PIX,e.total().subtract(BigDecimal.ONE)),
   new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO,new BigDecimal("10.00"))));
  var v=vendas.finalizar(r);
  assertEquals(0,new BigDecimal(v.troco()).compareTo(new BigDecimal("9.00")));
  assertEquals(v.id(),vendas.finalizar(r).id());
  assertEquals(StatusComanda.LIVRE,comandas.obterExtratoComanda(98).comanda().status());
  assertTrue(comandas.obterExtratoComanda(98).itens().isEmpty());
  comandas.lancarPeso(98,new ItemPesoRequest(100,UUID.randomUUID()));
  assertEquals(1,comandas.obterExtratoComanda(98).itens().size());
 });
 }
 @Test void insuficienteNaoLiberaNemGrava(){
 var tx=new TransactionTemplate(manager);
 tx.executeWithoutResult(t->{t.setRollbackOnly();
 comandas.lancarPeso(97,new ItemPesoRequest(1000,UUID.randomUUID()));
 var e=comandas.obterExtratoComanda(97);long antes=repository.count();
 var r=new FinalizarVendaRequest(97,UUID.randomUUID(),e.comanda().versao(),e.itens().stream().map(ItemComandaResponse::id).toList(),List.of(new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO,new BigDecimal("0.01"))));
 assertThrows(VendaException.class,()->vendas.finalizar(r));
 assertEquals(antes,repository.count());assertEquals(StatusComanda.EM_USO,comandas.obterExtratoComanda(97).comanda().status());
 });
 }
}
