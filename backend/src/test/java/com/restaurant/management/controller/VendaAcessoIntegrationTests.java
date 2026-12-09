package com.restaurant.management.controller;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
@SpringBootTest @AutoConfigureMockMvc
class VendaAcessoIntegrationTests {
 @Autowired MockMvc mvc;
 final String corpo="{\"numeroComanda\":1,\"versao\":0,\"itensIds\":[1],\"chaveIdempotencia\":\"00000000-0000-0000-0000-000000000008\",\"pagamentos\":[{\"forma\":\"DINHEIRO\",\"valor\":1}]}";
 @Test void exigeAutenticacaoEPerfil() throws Exception {
 mvc.perform(post("/api/v1/vendas/finalizar").contentType("application/json").content(corpo)).andExpect(status().isUnauthorized());
 mvc.perform(post("/api/v1/vendas/finalizar").with(user("balanca").roles("BALANCA")).contentType("application/json").content(corpo)).andExpect(status().isForbidden());
 for(String perfil:new String[]{"ADMIN","GERENTE","CAIXA"}) mvc.perform(post("/api/v1/vendas/finalizar").with(user("operador").roles(perfil)).contentType("application/json").content(corpo.replace("\"valor\":1","\"valor\":0"))).andExpect(status().isBadRequest());
 }
}