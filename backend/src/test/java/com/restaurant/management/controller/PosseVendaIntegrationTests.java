package com.restaurant.management.controller;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.*;
import com.restaurant.management.security.JwtTokenProvider;
import com.restaurant.management.service.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PosseVendaIntegrationTests {
    private static final String EMAIL = "caixa.posse@example.invalid";
    @Autowired MockMvc mvc;
    @Autowired ComandaService comandas;
    @Autowired VendaService vendas;
    @Autowired UsuarioRepository usuarios;
    @Autowired PerfilRepository perfis;
    @Autowired JwtTokenProvider tokens;

    @AfterEach void limparSessao() { SecurityContextHolder.clearContext(); }

    private Usuario caixa(String email) {
        return usuarios.saveAndFlush(Usuario.criarComSenhaCodificada("Caixa", email, "hash-sintetico",
                perfis.findByNome("ROLE_CAIXA").orElseThrow()));
    }
    private Long vender(Usuario operador) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(operador, null, operador.getAuthorities()));
        comandas.lancarPeso(93, new ItemPesoRequest(500, UUID.randomUUID()));
        var e = comandas.obterExtratoComanda(93);
        Long id = vendas.finalizar(new FinalizarVendaRequest(93, UUID.randomUUID(), e.comanda().versao(),
                e.itens().stream().map(ItemComandaResponse::id).toList(),
                List.of(new FinalizarVendaRequest.Pagamento(FormaPagamento.PIX, e.total())))).id();
        SecurityContextHolder.clearContext();
        return id;
    }
    private String bearer(Usuario usuario) { return "Bearer " + tokens.gerarToken(usuario); }

    @Test void trocaDeEmailPreservaAcessoEContaQueReutilizaOEmailNaoVeAsVendas() throws Exception {
        Usuario original = caixa(EMAIL);
        Long venda = vender(original);
        original.atualizar("Caixa", "caixa.posse.novo@example.invalid", original.getPerfis());
        usuarios.saveAndFlush(original);
        Usuario outro = caixa(EMAIL);

        mvc.perform(get("/api/v1/vendas").header("Authorization", bearer(original)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(venda));
        mvc.perform(get("/api/v1/vendas/{id}/comprovante/pdf", venda).header("Authorization", bearer(original)))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/vendas").header("Authorization", bearer(outro)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/v1/vendas/{id}/comprovante/pdf", venda).header("Authorization", bearer(outro)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/vendas/{id}/comprovante/pdf", venda).with(user("gestor").roles("GERENTE")))
                .andExpect(status().isOk());
    }
}
