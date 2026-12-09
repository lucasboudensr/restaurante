package com.restaurant.management.service;
import com.restaurant.management.dto.*;
import com.restaurant.management.entity.*;
import com.restaurant.management.repository.*;
import com.restaurant.management.exception.RecursoNaoEncontradoException;
import org.junit.jupiter.api.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import org.openpdf.text.pdf.PdfReader;
import org.openpdf.text.pdf.parser.PdfTextExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import java.io.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.nio.file.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
class ComprovanteServiceTests {
 @AfterEach void limpar(){SecurityContextHolder.clearContext();}
 private void usuario(String nome,String perfil){SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(nome,"",List.of(new SimpleGrantedAuthority("ROLE_"+perfil))));}
 @Test void geraFormatosComConteudoPersistido() throws Exception {
  var venda=new VendaResponse(42L,7,"32.50","40.00","7.50",Instant.parse("2026-01-02T15:00:00Z"),List.of(new FinalizarVendaRequest.Pagamento(FormaPagamento.PIX,new BigDecimal("20.00")),new FinalizarVendaRequest.Pagamento(FormaPagamento.DINHEIRO,new BigDecimal("20.00"))));
  var peso=new ItemComandaResponse(1L,TipoItem.PESO,StatusItem.ATIVO,null,"Refeição por peso",null,500,null,new BigDecimal("50.00"),new BigDecimal("25.00"),venda.dataFinalizacao(),null,null,null,null);
  var unidade=new ItemComandaResponse(2L,TipoItem.UNITARIO,StatusItem.ATIVO,1L,"Água com gás",1,null,new BigDecimal("7.50"),null,new BigDecimal("7.50"),venda.dataFinalizacao(),null,null,null,null);
  var dto=new ComprovanteResponse(venda,List.of(peso,unidade));
  byte[] pdf=new ComprovantePdfService().gerar(dto),docx=new ComprovanteDocxService().gerar(dto);
  assertThat(pdf).isNotEmpty(); assertThat(docx).isNotEmpty();
  String texto;
  try(var reader=new PdfReader(pdf)){texto=new PdfTextExtractor(reader).getTextFromPage(1);}
  try(var documento=new XWPFDocument(new ByteArrayInputStream(docx))){
   var textoDocx=documento.getParagraphs().stream().map(p->p.getText()).reduce("",(a,b)->a+"\n"+b);
   for(var t:List.of("#42","500 g","1 un","Água com gás","32,50","40,00","7,50","DINHEIRO","PIX")){assertThat(texto).contains(t);assertThat(textoDocx).contains(t);}
  }
  var pasta=Path.of("target","comprovantes-validacao"); Files.createDirectories(pasta); Files.write(pasta.resolve("venda-42.pdf"),pdf);Files.write(pasta.resolve("venda-42.docx"),docx);
 }
 @Test void consultaExcluiCanceladosEPreservaTotais(){
  var vendas=mock(VendaRepository.class);var itens=mock(ItemComandaRepository.class);var venda=mock(Venda.class);var comanda=mock(Comanda.class);
  when(vendas.findById(1L)).thenReturn(Optional.of(venda));when(venda.getOperador()).thenReturn("caixa");when(venda.getComanda()).thenReturn(comanda);
  when(venda.getTotal()).thenReturn(new BigDecimal("15.00"));when(venda.getTotalPago()).thenReturn(new BigDecimal("20.00"));when(venda.getTroco()).thenReturn(new BigDecimal("5.00"));when(venda.getPagamentos()).thenReturn(List.of());
  var cancelado=mock(ItemComanda.class);when(cancelado.getStatus()).thenReturn(StatusItem.CANCELADO);when(itens.findByVendaIdOrderByIdAsc(1L)).thenReturn(List.of(cancelado));
  usuario("caixa","CAIXA");var resposta=new ComprovanteService(vendas,itens).consultar(1L);assertThat(resposta.itens()).isEmpty();assertThat(resposta.venda().total()).isEqualTo("15.00");assertThat(resposta.venda().troco()).isEqualTo("5.00");
 }
 @Test void bloqueiaOutroOperadorEInexistente(){
  var vendas=mock(VendaRepository.class);var itens=mock(ItemComandaRepository.class);var venda=mock(Venda.class);when(venda.getOperador()).thenReturn("outro");when(vendas.findById(1L)).thenReturn(Optional.of(venda));
  var service=new ComprovanteService(vendas,itens);usuario("caixa","CAIXA");assertThatThrownBy(()->service.consultar(1L)).isInstanceOf(AccessDeniedException.class);assertThatThrownBy(()->service.consultar(2L)).isInstanceOf(RecursoNaoEncontradoException.class);verifyNoInteractions(itens);
 }
}
