package com.restaurant.management.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.restaurant.management.dto.ComprovanteResponse;
import com.restaurant.management.dto.FinalizarVendaRequest;
import com.restaurant.management.dto.ItemComandaResponse;
import com.restaurant.management.dto.VendaResponse;
import com.restaurant.management.entity.FormaPagamento;
import com.restaurant.management.entity.StatusItem;
import com.restaurant.management.entity.TipoItem;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.junit.jupiter.api.Test;
import org.openpdf.text.pdf.PdfReader;
import org.openpdf.text.pdf.parser.PdfTextExtractor;

class ComprovanteApresentacaoTests {
    private static final Instant DATA = Instant.parse("2026-01-02T01:30:00Z");

    private static ComprovanteResponse venda(int quantidadeItens) {
        var itens = IntStream.rangeClosed(1, quantidadeItens).mapToObj(i -> new ItemComandaResponse((long) i,
                TipoItem.UNITARIO, StatusItem.ATIVO, 1L, "Produto com descrição extensa para conferir a quebra de linha no comprovante, item " + i,
                1, null, new BigDecimal("1234.50"), null, new BigDecimal("1234.50"), DATA, null, null, null, null)).toList();
        return new ComprovanteResponse(new VendaResponse(9L, 3, "1234567.89", "1234567.89", "0.00", DATA, List.of(
                new FinalizarVendaRequest.Pagamento(FormaPagamento.CARTAO_CREDITO, new BigDecimal("1234000.00")),
                new FinalizarVendaRequest.Pagamento(FormaPagamento.CARTAO_DEBITO, new BigDecimal("567.89")))), itens);
    }

    @Test
    void formataMilharFormasDePagamentoEHorarioDeBrasiliaNosDoisFormatos() throws Exception {
        var dados = venda(1);
        String pdf;
        try (var leitor = new PdfReader(new ComprovantePdfService().gerar(dados))) {
            pdf = new PdfTextExtractor(leitor).getTextFromPage(1);
        }
        try (var documento = new XWPFDocument(new ByteArrayInputStream(new ComprovanteDocxService().gerar(dados)))) {
            var docx = documento.getParagraphs().stream().map(XWPFParagraph::getText).collect(Collectors.joining("\n"));
            assertThat(documento.getAllPictures()).hasSize(1);
            for (var texto : List.of(pdf, docx)) {
                assertThat(texto).contains("Self-service", "R$ 1.234.567,89", "R$ 1.234,50/un", "CARTÃO DE CRÉDITO",
                        "CARTÃO DE DÉBITO", "R$ 567,89", "01/01/2026 22:30:00", "não substitui documento fiscal");
            }
        }
    }

    @Test
    void mantemTodosOsItensEmVendaComVariasPaginas() throws Exception {
        var bytes = new ComprovantePdfService().gerar(venda(60));
        var texto = new StringBuilder();
        try (var leitor = new PdfReader(bytes)) {
            assertThat(leitor.getNumberOfPages()).isGreaterThan(1);
            for (int pagina = 1; pagina <= leitor.getNumberOfPages(); pagina++) {
                texto.append(new PdfTextExtractor(leitor).getTextFromPage(pagina)).append('\n');
            }
        }
        assertThat(texto.toString().split("1 un x", -1)).hasSize(61);
        assertThat(texto).contains("Troco");
        var pasta = Files.createDirectories(Path.of("target", "comprovantes-validacao"));
        Files.write(pasta.resolve("venda-longa.pdf"), bytes);
    }
}
