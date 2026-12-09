package com.restaurant.management.controller;
import com.restaurant.management.dto.PaginaResponse;
import com.restaurant.management.dto.VendaResponse;
import com.restaurant.management.service.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.*;
@RestController
@RequestMapping("/api/v1/vendas")
@PreAuthorize("hasAnyRole('ADMIN','GERENTE','CAIXA')")
public class ComprovanteController {
 private final ComprovanteService dados; private final ComprovantePdfService pdf; private final ComprovanteDocxService docx;
 public ComprovanteController(ComprovanteService dados, ComprovantePdfService pdf, ComprovanteDocxService docx) {this.dados=dados;this.pdf=pdf;this.docx=docx;}
 @GetMapping public PaginaResponse<VendaResponse> historico(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {return PaginaResponse.de(dados.historico(page,size));}
 @GetMapping("/{id}/comprovante/pdf") public ResponseEntity<byte[]> pdf(@PathVariable Long id) {return arquivo(id,"pdf","application/pdf",pdf.gerar(dados.consultar(id)));}
 @GetMapping("/{id}/comprovante/docx") public ResponseEntity<byte[]> docx(@PathVariable Long id) {return arquivo(id,"docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document",docx.gerar(dados.consultar(id)));}
 private ResponseEntity<byte[]> arquivo(Long id,String extensao,String tipo,byte[] bytes) {
  return ResponseEntity.ok().contentType(MediaType.parseMediaType(tipo)).contentLength(bytes.length).cacheControl(CacheControl.noStore())
   .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename("comprovante-venda-"+id+"."+extensao).build().toString()).body(bytes);
 }
}
