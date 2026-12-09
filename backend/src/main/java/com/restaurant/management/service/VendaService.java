package com.restaurant.management.service;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.*;
import com.restaurant.management.exception.VendaException;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
@Service @Validated
@PreAuthorize("hasAnyRole('ADMIN','GERENTE','CAIXA')")
public class VendaService {
 private final ComandaRepository comandas; private final ItemComandaRepository itens; private final VendaRepository vendas; private final Clock clock;
 public VendaService(ComandaRepository c,ItemComandaRepository i,VendaRepository v,Clock clock){comandas=c;itens=i;vendas=v;this.clock=clock;}
 @Transactional
 public VendaResponse finalizar(@NotNull @Valid FinalizarVendaRequest r){
  var c=comandas.buscarPorNumeroParaAtualizacao(r.numeroComanda()).orElseThrow(()->new VendaException("Comanda inválida."));
  var autenticacao=SecurityContextHolder.getContext().getAuthentication();
  var operador=autenticacao.getName();
  var operadorId=autenticacao.getPrincipal() instanceof Usuario u?u.getId():null;
  var anterior=vendas.findByChaveIdempotencia(r.chaveIdempotencia());
  if(anterior.isPresent()){
   var v=anterior.get();
   var ids=itens.findByVendaIdOrderByIdAsc(v.getId()).stream().filter(i->i.getStatus()==StatusItem.ATIVO).map(ItemComanda::getId).sorted().toList();
   boolean iguais=v.getPagamentos().size()==r.pagamentos().size();
   for(int n=0;iguais && n<r.pagamentos().size();n++) iguais=v.getPagamentos().get(n).getForma()==r.pagamentos().get(n).forma() && v.getPagamentos().get(n).getValor().compareTo(r.pagamentos().get(n).valor())==0;
   if(!v.getComanda().getId().equals(c.getId()) || !v.getOperador().equals(operador) || !v.getVersaoComanda().equals(r.versao()) || !ids.equals(r.itensIds().stream().sorted().toList()) || !iguais)
    throw new VendaException("Chave de finalização já utilizada com outros dados.");
   return VendaResponse.de(v);
  }
  var lista=itens.findByComandaIdOrderByDataLancamentoAscIdAsc(c.getId());
  var ativos=lista.stream().filter(i->i.getStatus()==StatusItem.ATIVO).toList();
  if(c.getStatus()!=StatusComanda.EM_USO || !c.getVersao().equals(r.versao()) || ativos.isEmpty()
   || !ativos.stream().map(ItemComanda::getId).sorted().toList().equals(r.itensIds().stream().sorted().toList()))
   throw new VendaException("Comanda inválida ou extrato alterado. Consulte o extrato novamente.");
  var total=ativos.stream().map(ItemComanda::getValor).reduce(BigDecimal.ZERO,BigDecimal::add);
  if(total.signum()<=0) throw new VendaException("Comanda sem itens válidos para finalização.");
  var pago=r.pagamentos().stream().map(FinalizarVendaRequest.Pagamento::valor).reduce(BigDecimal.ZERO,BigDecimal::add);
  var dinheiro=r.pagamentos().stream().filter(p->p.forma()==FormaPagamento.DINHEIRO).map(FinalizarVendaRequest.Pagamento::valor).reduce(BigDecimal.ZERO,BigDecimal::add);
  var troco=pago.subtract(total);
  if(troco.signum()<0) throw new VendaException("Pagamento insuficiente para cobrir o total devido.");
  if(troco.compareTo(dinheiro)>0) throw new VendaException("Troco permitido somente sobre pagamento em dinheiro.");
  var agora=clock.instant();
  var venda=new Venda(c,r.chaveIdempotencia(),operador,operadorId,agora,total,pago,troco);
  r.pagamentos().forEach(p->venda.adicionar(p.forma(),p.valor()));
  vendas.saveAndFlush(venda);
  lista.forEach(i->i.vincularVenda(venda)); itens.flush();
  c.alterarStatus(StatusComanda.LIVRE,agora); comandas.saveAndFlush(c);
  return VendaResponse.de(venda);
 }
}
