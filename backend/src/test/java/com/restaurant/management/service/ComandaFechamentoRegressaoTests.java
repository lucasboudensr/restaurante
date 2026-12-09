package com.restaurant.management.service;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.transaction.annotation.Transactional;
import com.restaurant.management.dto.ItemPesoRequest;
import com.restaurant.management.exception.ComandaConflitoException;
import com.restaurant.management.entity.StatusComanda;
@SpringBootTest @Transactional @WithMockUser(roles="CAIXA")
class ComandaFechamentoRegressaoTests {
 @Autowired ComandaService service;
 @Test void naoLiberaConsumoSemPagamento(){
 service.lancarPeso(95,new ItemPesoRequest(500,java.util.UUID.randomUUID()));
 var c=service.obterExtratoComanda(95).comanda();
 assertThrows(ComandaConflitoException.class,()->service.encerrarUso(c.id(),c.versao()));
 assertEquals(StatusComanda.EM_USO,service.obterExtratoComanda(95).comanda().status());
 }
}