package com.restaurant.management.controller;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
@SpringBootTest @AutoConfigureMockMvc
class ComprovanteAcessoIntegrationTests {
 @Autowired MockMvc mvc;
 @Autowired com.restaurant.management.service.ComandaService comandas;
 @Autowired com.restaurant.management.service.VendaService vendas;
 @Test @org.springframework.transaction.annotation.Transactional
 @org.springframework.security.test.context.support.WithMockUser(username="caixa-comprovante",roles="CAIXA")
 void entregaArquivosDaVendaFinalizada() throws Exception {
  comandas.lancarPeso(96,new com.restaurant.management.dto.ItemPesoRequest(500,java.util.UUID.randomUUID()));
  var extrato=comandas.obterExtratoComanda(96);
  var venda=vendas.finalizar(new com.restaurant.management.dto.FinalizarVendaRequest(96,java.util.UUID.randomUUID(),extrato.comanda().versao(),extrato.itens().stream().map(com.restaurant.management.dto.ItemComandaResponse::id).toList(),java.util.List.of(new com.restaurant.management.dto.FinalizarVendaRequest.Pagamento(com.restaurant.management.entity.FormaPagamento.DINHEIRO,extrato.total().add(java.math.BigDecimal.TEN)))));
  for(String formato:new String[]{"pdf","docx"}) {
   String url="/api/v1/vendas/"+venda.id()+"/comprovante/"+formato;
   var resultado=mvc.perform(get(url)).andExpect(status().isOk()).andReturn().getResponse();
   org.assertj.core.api.Assertions.assertThat(resultado.getContentAsByteArray()).isNotEmpty();
   org.assertj.core.api.Assertions.assertThat(resultado.getHeader("Content-Disposition")).contains("comprovante-venda-"+venda.id()+"."+formato);
   org.assertj.core.api.Assertions.assertThat(resultado.getContentType()).isEqualTo(formato.equals("pdf")?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document");
   mvc.perform(get(url).with(user("outro-caixa").roles("CAIXA"))).andExpect(status().isForbidden());
   mvc.perform(get(url).with(user("gerente").roles("GERENTE"))).andExpect(status().isOk());
  }
 }
 @Test void exigePerfilEControlaVendaInexistente() throws Exception {
  for(String formato:new String[]{"pdf","docx"}) {
   String url="/api/v1/vendas/9223372036854775807/comprovante/"+formato;
   mvc.perform(get(url)).andExpect(status().isUnauthorized());
   mvc.perform(get(url).with(user("balanca").roles("BALANCA"))).andExpect(status().isForbidden());
   mvc.perform(get(url).with(user("gestor").roles("GERENTE"))).andExpect(status().isNotFound());
  }
 }
 @Test void validaPaginacao() throws Exception {mvc.perform(get("/api/v1/vendas?size=101").with(user("gestor").roles("ADMIN"))).andExpect(status().isBadRequest());}
}
