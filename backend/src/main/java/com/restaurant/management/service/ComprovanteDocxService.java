package com.restaurant.management.service;

import com.restaurant.management.dto.ComprovanteResponse;
import com.restaurant.management.exception.DocumentoGeracaoException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigInteger;
import java.util.List;
import org.apache.poi.openxml4j.exceptions.InvalidFormatException;
import org.apache.poi.util.Units;
import org.apache.poi.xwpf.usermodel.Borders;
import org.apache.poi.xwpf.usermodel.Document;
import org.apache.poi.xwpf.usermodel.TextAlignment;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTPPr;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STShd;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STTabJc;
import org.springframework.stereotype.Service;

@Service
public class ComprovanteDocxService {
    // Medidas em twips: A4 com margens de 2 cm.
    private static final int LARGURA = 11906;
    private static final int ALTURA = 16838;
    private static final int MARGEM = 1134;
    private static final int RECUO_FAIXA = 220;
    private static final String PRETO = "000000";
    private static final String BRANCO = "FFFFFF";

    public byte[] gerar(ComprovanteResponse comprovante) {
        var texto = ComprovanteTexto.de(comprovante);
        try (var documento = new XWPFDocument(); var saida = new ByteArrayOutputStream()) {
            documento.getProperties().getCoreProperties().setTitle(texto.titulo());
            pagina(documento);
            cabecalho(documento);
            trecho(paragrafo(documento, 560, 60), texto.titulo(), 20, true, PRETO);
            trecho(paragrafo(documento, 0, 0), texto.comanda(), 12, true, PRETO);
            trecho(paragrafo(documento, 0, 0), texto.data(), 10, false, ComprovanteTexto.CINZA);

            secao(documento, "Itens");
            for (var item : texto.itens()) {
                var linha = linha(documento, item.descricao(), item.valor(), 11, false, true, PRETO);
                linha.setKeepNext(true);
                var detalhe = paragrafo(documento, 0, 100);
                trecho(detalhe, item.detalhe(), 9.5, false, ComprovanteTexto.CINZA);
                detalhe.setBorderBottom(Borders.SINGLE);
                propriedades(detalhe).getPBdr().getBottom().setColor(ComprovanteTexto.LINHA);
            }
            var total = linha(documento, "Total", texto.total(), 16, true, true, BRANCO);
            total.setSpacingBefore(360);
            fundo(total);

            secao(documento, "Pagamentos").setSpacingBefore(480);
            texto.pagamentos().forEach(p -> linha(documento, p.rotulo(), p.valor(), 11, false, false, PRETO).setKeepNext(true));
            linha(documento, "Total pago", texto.totalPago(), 11, false, false, PRETO).setKeepNext(true);
            linha(documento, "Troco", texto.troco(), 13, true, true, PRETO);
            trecho(paragrafo(documento, 400, 0), ComprovanteTexto.AVISO, 9, false, ComprovanteTexto.CINZA);
            documento.write(saida);
            return saida.toByteArray();
        } catch (IOException | InvalidFormatException e) {
            throw new DocumentoGeracaoException(e);
        }
    }

    private static void pagina(XWPFDocument documento) {
        var secao = documento.getDocument().getBody().addNewSectPr();
        var tamanho = secao.addNewPgSz();
        tamanho.setW(BigInteger.valueOf(LARGURA));
        tamanho.setH(BigInteger.valueOf(ALTURA));
        var margem = secao.addNewPgMar();
        var valor = BigInteger.valueOf(MARGEM);
        margem.setTop(valor);
        margem.setBottom(valor);
        margem.setLeft(valor);
        margem.setRight(valor);
    }

    private static void cabecalho(XWPFDocument documento) throws IOException, InvalidFormatException {
        var faixa = paragrafo(documento, 0, 0);
        fundo(faixa);
        try (var imagem = new ByteArrayInputStream(ComprovanteTexto.marca())) {
            faixa.createRun().addPicture(imagem, Document.PICTURE_TYPE_PNG, "marca.png", Units.toEMU(32), Units.toEMU(32));
        }
        trecho(faixa, "  " + ComprovanteTexto.NOME, 16, true, BRANCO);
        trecho(faixa, " " + ComprovanteTexto.COMPLEMENTO, 11, false, BRANCO);
    }

    private static XWPFParagraph secao(XWPFDocument documento, String titulo) {
        var paragrafo = paragrafo(documento, 320, 100);
        paragrafo.setKeepNext(true);
        trecho(paragrafo, titulo, 13, true, PRETO);
        return paragrafo;
    }

    private static XWPFParagraph linha(XWPFDocument documento, String rotulo, String valor, double tamanho,
                                       boolean rotuloForte, boolean valorForte, String cor) {
        var paragrafo = paragrafo(documento, 60, 20);
        var tabulacao = propriedades(paragrafo).addNewTabs().addNewTab();
        tabulacao.setVal(STTabJc.RIGHT);
        tabulacao.setPos(BigInteger.valueOf(LARGURA - 2L * MARGEM));
        trecho(paragrafo, rotulo, tamanho, rotuloForte, cor);
        paragrafo.createRun().addTab();
        trecho(paragrafo, valor, tamanho, valorForte, cor);
        return paragrafo;
    }

    private static XWPFParagraph paragrafo(XWPFDocument documento, int antes, int depois) {
        var paragrafo = documento.createParagraph();
        paragrafo.setSpacingBefore(antes);
        paragrafo.setSpacingAfter(depois);
        return paragrafo;
    }

    private static void trecho(XWPFParagraph paragrafo, String texto, double tamanho, boolean forte, String cor) {
        XWPFRun trecho = paragrafo.createRun();
        trecho.setFontFamily("Arial");
        trecho.setFontSize(tamanho);
        trecho.setBold(forte);
        trecho.setColor(cor);
        trecho.setText(texto);
    }

    private static void fundo(XWPFParagraph paragrafo) {
        var fundo = propriedades(paragrafo).addNewShd();
        fundo.setVal(STShd.CLEAR);
        fundo.setColor("auto");
        fundo.setFill(ComprovanteTexto.BETERRABA);
        // Bordas da mesma cor dão respiro à faixa; o recuo compensa a largura que elas acrescentam.
        paragrafo.setBorderTop(Borders.SINGLE);
        paragrafo.setBorderBottom(Borders.SINGLE);
        paragrafo.setBorderLeft(Borders.SINGLE);
        paragrafo.setBorderRight(Borders.SINGLE);
        var bordas = propriedades(paragrafo).getPBdr();
        for (var borda : List.of(bordas.getTop(), bordas.getBottom(), bordas.getLeft(), bordas.getRight())) {
            borda.setColor(ComprovanteTexto.BETERRABA);
            borda.setSz(BigInteger.valueOf(8));
            borda.setSpace(BigInteger.valueOf(8));
        }
        bordas.getLeft().setSpace(BigInteger.TEN);
        bordas.getRight().setSpace(BigInteger.TEN);
        paragrafo.setIndentationLeft(RECUO_FAIXA);
        paragrafo.setIndentationRight(RECUO_FAIXA);
        paragrafo.setVerticalAlignment(TextAlignment.CENTER);
        if (propriedades(paragrafo).isSetTabs()) {
            propriedades(paragrafo).getTabs().getTabArray(0).setPos(BigInteger.valueOf(LARGURA - 2L * MARGEM - RECUO_FAIXA));
        }
    }

    private static CTPPr propriedades(XWPFParagraph paragrafo) {
        var xml = paragrafo.getCTP();
        return xml.isSetPPr() ? xml.getPPr() : xml.addNewPPr();
    }
}
