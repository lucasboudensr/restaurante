package com.restaurant.management.service;

import com.restaurant.management.dto.ComprovanteResponse;
import com.restaurant.management.exception.DocumentoGeracaoException;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import org.openpdf.text.Document;
import org.openpdf.text.DocumentException;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.FontFactory;
import org.openpdf.text.Image;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

@Service
public class ComprovantePdfService {
    private static final Color BETERRABA = cor(ComprovanteTexto.BETERRABA);
    private static final Color CINZA = cor(ComprovanteTexto.CINZA);
    private static final Color LINHA = cor(ComprovanteTexto.LINHA);

    public byte[] gerar(ComprovanteResponse comprovante) {
        var texto = ComprovanteTexto.de(comprovante);
        var saida = new ByteArrayOutputStream();
        try (var documento = new Document(PageSize.A4, 56, 56, 48, 48)) {
            PdfWriter.getInstance(documento, saida);
            documento.addTitle(texto.titulo());
            documento.open();
            documento.add(cabecalho());
            documento.add(paragrafo(texto.titulo(), fonte(20, true, Color.BLACK), 22));
            documento.add(paragrafo(texto.comanda(), fonte(12, true, Color.BLACK), 6));
            documento.add(paragrafo(texto.data(), fonte(10, false, CINZA), 2));

            documento.add(paragrafo("Itens", fonte(13, true, Color.BLACK), 20));
            var itens = tabela();
            for (var item : texto.itens()) {
                var descricao = celula(new Paragraph(), Element.ALIGN_LEFT);
                descricao.addElement(new Paragraph(item.descricao(), fonte(11, false, Color.BLACK)));
                descricao.addElement(new Paragraph(item.detalhe(), fonte(9.5f, false, CINZA)));
                itens.addCell(comLinha(descricao));
                itens.addCell(comLinha(celula(new Paragraph(item.valor(), fonte(11, true, Color.BLACK)), Element.ALIGN_RIGHT)));
            }
            documento.add(itens);

            var total = new PdfPTable(new float[] {1, 2});
            total.setWidthPercentage(100);
            total.setSpacingBefore(12);
            total.addCell(destaque(celula(new Paragraph("Total", fonte(13, false, Color.WHITE)), Element.ALIGN_LEFT)));
            total.addCell(destaque(celula(new Paragraph(texto.total(), fonte(18, true, Color.WHITE)), Element.ALIGN_RIGHT)));
            documento.add(total);

            var pagamentos = tabela();
            pagamentos.setKeepTogether(true);
            var titulo = celula(new Paragraph("Pagamentos", fonte(13, true, Color.BLACK)), Element.ALIGN_LEFT);
            titulo.setColspan(2);
            titulo.setPaddingTop(20);
            pagamentos.addCell(titulo);
            texto.pagamentos().forEach(p -> linha(pagamentos, p.rotulo(), p.valor(), false));
            linha(pagamentos, "Total pago", texto.totalPago(), false);
            linha(pagamentos, "Troco", texto.troco(), true);
            documento.add(pagamentos);
            documento.add(paragrafo(ComprovanteTexto.AVISO, fonte(9, false, CINZA), 24));
        } catch (DocumentException | IOException e) {
            throw new DocumentoGeracaoException(e);
        }
        return saida.toByteArray();
    }

    private static PdfPTable cabecalho() throws IOException {
        var faixa = new PdfPTable(new float[] {1, 8});
        faixa.setWidthPercentage(100);
        var imagem = Image.getInstance(ComprovanteTexto.marca());
        imagem.scaleToFit(36, 36);
        var marca = new PdfPCell(imagem, false);
        marca.setPaddingLeft(14);
        faixa.addCell(destaque(marca));
        var nome = new PdfPCell();
        nome.addElement(new Paragraph(16, ComprovanteTexto.NOME, fonte(15, true, Color.WHITE)));
        nome.addElement(new Paragraph(12, ComprovanteTexto.COMPLEMENTO, fonte(10, false, Color.WHITE)));
        nome.setPaddingBottom(12);
        faixa.addCell(destaque(nome));
        return faixa;
    }

    private static PdfPTable tabela() {
        var tabela = new PdfPTable(new float[] {3, 1.4f});
        tabela.setWidthPercentage(100);
        return tabela;
    }

    private static void linha(PdfPTable tabela, String rotulo, String valor, boolean forte) {
        var fonte = fonte(forte ? 13 : 11, forte, Color.BLACK);
        tabela.addCell(celula(new Paragraph(rotulo, fonte), Element.ALIGN_LEFT));
        tabela.addCell(celula(new Paragraph(valor, fonte), Element.ALIGN_RIGHT));
    }

    private static PdfPCell celula(Paragraph conteudo, int alinhamento) {
        var celula = new PdfPCell(conteudo);
        celula.setBorder(Rectangle.NO_BORDER);
        celula.setHorizontalAlignment(alinhamento);
        celula.setVerticalAlignment(Element.ALIGN_MIDDLE);
        celula.setPadding(4);
        celula.setPaddingLeft(0);
        celula.setPaddingRight(0);
        return celula;
    }

    private static PdfPCell comLinha(PdfPCell celula) {
        celula.setBorder(Rectangle.BOTTOM);
        celula.setBorderColor(LINHA);
        celula.setPaddingBottom(8);
        return celula;
    }

    private static PdfPCell destaque(PdfPCell celula) {
        celula.setBorder(Rectangle.NO_BORDER);
        celula.setBackgroundColor(BETERRABA);
        celula.setVerticalAlignment(Element.ALIGN_MIDDLE);
        celula.setPaddingTop(10);
        celula.setPaddingBottom(12);
        celula.setPaddingLeft(14);
        celula.setPaddingRight(14);
        return celula;
    }

    private static Paragraph paragrafo(String texto, Font fonte, float antes) {
        var paragrafo = new Paragraph(texto, fonte);
        paragrafo.setSpacingBefore(antes);
        return paragrafo;
    }

    private static Font fonte(float tamanho, boolean forte, Color cor) {
        return FontFactory.getFont(forte ? FontFactory.HELVETICA_BOLD : FontFactory.HELVETICA, tamanho, Font.NORMAL, cor);
    }

    private static Color cor(String hexadecimal) { return Color.decode("#" + hexadecimal); }
}
