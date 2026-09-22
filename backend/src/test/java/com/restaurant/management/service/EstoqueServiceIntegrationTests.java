package com.restaurant.management.service;

import static org.assertj.core.api.Assertions.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.TipoMovimentacao;
import com.restaurant.management.exception.EstoqueException;

@SpringBootTest
class EstoqueServiceIntegrationTests {
    private static final String EMAIL = "estoque.teste@example.invalid";
    @Autowired EstoqueService service;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlatformTransactionManager transactions;
    @Autowired PasswordEncoder encoder;
    @org.springframework.test.context.bean.override.mockito.MockitoSpyBean
    com.restaurant.management.repository.MovimentacaoEstoqueRepository movimentos;
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    java.time.Clock clock;
    private Long usuario;
    private Long produto;

    @BeforeEach
    void preparar() {
        org.mockito.Mockito.when(clock.instant()).thenReturn(java.time.Instant.parse("2026-09-01T12:00:00.123456789Z"));
        usuario = jdbc.queryForObject("INSERT INTO tb_usuario(nome,email,senha) VALUES (?,?,?) RETURNING id",
                Long.class, "Responsavel Estoque", EMAIL, encoder.encode("Senha-Teste@123"));
        jdbc.update("INSERT INTO tb_usuario_perfil SELECT ?, id FROM tb_perfil WHERE nome='ROLE_ADMIN'", usuario);
        produto = jdbc.queryForObject("""
                INSERT INTO tb_produto(codigo_barras,nome,preco,categoria_id)
                SELECT 'teste-estoque', 'Produto Estoque Teste', 10, id FROM tb_categoria WHERE nome='Bebidas' RETURNING id
                """, Long.class);
        autenticar();
    }
    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
        jdbc.update("DELETE FROM tb_movimentacao_estoque WHERE produto_id=?", produto);
        jdbc.update("DELETE FROM tb_produto WHERE id=?", produto);
        jdbc.update("DELETE FROM tb_usuario_perfil WHERE usuario_id=?", usuario);
        jdbc.update("DELETE FROM tb_usuario WHERE id=?", usuario);
    }
    private void autenticar() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(EMAIL,null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }
    private MovimentacaoRequest pedido(TipoMovimentacao tipo, int quantidade) {
        return new MovimentacaoRequest(UUID.randomUUID(),tipo,quantidade,"Contagem conferida");
    }
    private int saldo() { return jdbc.queryForObject("SELECT saldo FROM tb_produto WHERE id=?",Integer.class,produto); }
    private long registros() { return jdbc.queryForObject("SELECT COUNT(*) FROM tb_movimentacao_estoque WHERE produto_id=?",Long.class,produto); }

    @ParameterizedTest @EnumSource(TipoMovimentacao.class)
    void deveRegistrarTiposComSaldoEAuditoria(TipoMovimentacao tipo) {
        service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,10));
        var resposta=service.movimentar(produto,pedido(tipo,3));
        assertThat(saldo()).isEqualTo(tipo.entrada()?13:7);
        assertThat(resposta.saldoAnterior()).isEqualTo(10);
        assertThat(resposta.saldoPosterior()).isEqualTo(saldo());
        assertThat(resposta.usuarioId()).isEqualTo(usuario);
        assertThat(resposta.responsavel()).isEqualTo("Responsavel Estoque");
        var historico=service.extrato(produto,0,20).content();
        assertThat(historico).hasSize(2);
        assertThat(historico.get(0).data()).isBeforeOrEqualTo(historico.get(1).data());
        assertThat(historico.get(0).id()).isLessThan(historico.get(1).id());
    }
    @Test void deveRecusarSaldoNegativoSemPersistir() {
        service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,2));
        for(var tipo:List.of(TipoMovimentacao.SAIDA,TipoMovimentacao.AJUSTE_SAIDA)) {
            assertThatThrownBy(()->service.movimentar(produto,pedido(tipo,3)))
                .isInstanceOf(EstoqueException.class).hasMessage("Saldo insuficiente para esta saída.");
        }
        assertThat(saldo()).isEqualTo(2); assertThat(registros()).isEqualTo(1);
        service.movimentar(produto,pedido(TipoMovimentacao.SAIDA,2));
        assertThat(saldo()).isZero();
    }
    @Test void deveRepetirSemDuplicarERejeitarChaveComOutrosDados() {
        var pedido=pedido(TipoMovimentacao.ENTRADA,5);
        var primeira=service.movimentar(produto,pedido);
        assertThat(service.movimentar(produto,pedido)).isEqualTo(primeira);
        assertThatThrownBy(()->service.movimentar(produto,new MovimentacaoRequest(pedido.chave(),pedido.tipo(),6,pedido.justificativa())))
            .isInstanceOf(EstoqueException.class);
        assertThat(saldo()).isEqualTo(5); assertThat(registros()).isEqualTo(1);
    }
    @Test void deveValidarQuantidadeAjusteProdutoAtivoELimite() {
        assertThatThrownBy(()->service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,0)))
            .isInstanceOf(jakarta.validation.ConstraintViolationException.class);
        assertThatThrownBy(()->service.movimentar(produto,new MovimentacaoRequest(UUID.randomUUID(),TipoMovimentacao.AJUSTE_ENTRADA,1," ")))
            .isInstanceOf(EstoqueException.class);
        service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,Integer.MAX_VALUE));
        assertThatThrownBy(()->service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,1))).isInstanceOf(EstoqueException.class);
        jdbc.update("UPDATE tb_produto SET ativo=false WHERE id=?",produto);
        assertThatThrownBy(()->service.movimentar(produto,pedido(TipoMovimentacao.SAIDA,1))).isInstanceOf(EstoqueException.class);
        assertThatThrownBy(()->service.minimo(produto,new EstoqueMinimoRequest(1))).isInstanceOf(EstoqueException.class);
        assertThat(registros()).isEqualTo(1);
    }
    @Test void deveFiltrarPosicaoEDestacarApenasAbaixoDoMinimo() {
        service.minimo(produto,new EstoqueMinimoRequest(5));
        assertThat(service.listar("teste-estoque",true,true,0,20).content()).singleElement()
            .satisfies(p->assertThat(p.baixoEstoque()).isTrue());
        service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,5));
        assertThat(service.listar("teste-estoque",true,true,0,20).content()).isEmpty();
        assertThat(service.listar("Produto Estoque",true,false,0,20).content()).hasSize(1);
    }
    @Test void deveReverterSaldoEHistoricoQuandoTransacaoFalha() {
        assertThatThrownBy(()->new TransactionTemplate(transactions).executeWithoutResult(status->{
            service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,10));
            throw new IllegalStateException("Falha simulada");
        })).isInstanceOf(IllegalStateException.class);
        assertThat(saldo()).isZero(); assertThat(registros()).isZero();
    }
    @Test void deveReverterSaldoQuandoInsercaoDeHistoricoFalha() {
        org.mockito.Mockito.doThrow(new org.springframework.dao.DataIntegrityViolationException("Falha simulada"))
            .when(movimentos).saveAndFlush(org.mockito.ArgumentMatchers.any());
        assertThatThrownBy(()->service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,2)))
            .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        assertThat(saldo()).isZero(); assertThat(registros()).isZero();
    }
    @Test void deveSerializarSaidasConcorrentes() throws Exception {
        service.movimentar(produto,pedido(TipoMovimentacao.ENTRADA,10));
        CountDownLatch iniciar=new CountDownLatch(1);
        try(var executor=Executors.newFixedThreadPool(2)) {
            Callable<Boolean> tarefa=()->{autenticar();try{iniciar.await(10,TimeUnit.SECONDS);
                service.movimentar(produto,pedido(TipoMovimentacao.SAIDA,7));return true;
            }catch(EstoqueException e){return false;}finally{SecurityContextHolder.clearContext();}};
            var a=executor.submit(tarefa);var b=executor.submit(tarefa);iniciar.countDown();
            assertThat(List.of(a.get(15,TimeUnit.SECONDS),b.get(15,TimeUnit.SECONDS))).containsExactlyInAnyOrder(true,false);
        }
        assertThat(saldo()).isEqualTo(3);assertThat(registros()).isEqualTo(2);
    }
}
