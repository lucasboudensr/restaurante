package com.restaurant.management.service;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import com.restaurant.management.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.*;
@Service
@PreAuthorize("hasAnyRole('ADMIN','GERENTE','CAIXA')")
public class ComprovanteService {
 private final VendaRepository vendas;
 private final ItemComandaRepository itens;
 public ComprovanteService(VendaRepository vendas, ItemComandaRepository itens) { this.vendas=vendas; this.itens=itens; }
 private boolean gestor() { return SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_GERENTE")); }
 // A posse segue a conta, não o e-mail, que pode mudar ou ser reutilizado.
 private boolean propria(Venda venda) {
  var autenticacao=SecurityContextHolder.getContext().getAuthentication();
  return autenticacao.getPrincipal() instanceof Usuario u ? u.getId().equals(venda.getOperadorId()) : venda.getOperador().equals(autenticacao.getName());
 }
 private Page<Venda> proprias(Pageable pagina) {
  var autenticacao=SecurityContextHolder.getContext().getAuthentication();
  return autenticacao.getPrincipal() instanceof Usuario u ? vendas.findByOperadorId(u.getId(),pagina) : vendas.findByOperador(autenticacao.getName(),pagina);
 }
 @Transactional(readOnly=true)
 public ComprovanteResponse consultar(Long id) {
  if(id==null || id<=0) throw new IllegalArgumentException();
  var venda=vendas.findById(id).orElseThrow(RecursoNaoEncontradoException::new);
  if(!gestor() && !propria(venda)) throw new AccessDeniedException("Acesso negado");
  return new ComprovanteResponse(VendaResponse.de(venda), itens.findByVendaIdOrderByIdAsc(id).stream().filter(i -> i.getStatus()==StatusItem.ATIVO).map(ItemComandaResponse::de).toList());
 }
 @Transactional(readOnly=true)
 public Page<VendaResponse> historico(int page, int size) {
  if(page<0 || size<1 || size>100) throw new IllegalArgumentException();
  var pagina=PageRequest.of(page,size,Sort.by(Sort.Order.desc("dataFinalizacao"),Sort.Order.desc("id")));
  return (gestor()?vendas.findAll(pagina):proprias(pagina)).map(VendaResponse::de);
 }
}
