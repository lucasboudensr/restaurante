package com.restaurant.management.service;

import com.restaurant.management.dto.ComprovanteResponse;
import com.restaurant.management.entity.FormaPagamento;
import com.restaurant.management.entity.TipoItem;
import java.io.IOException;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/** Conteúdo e identidade comuns aos comprovantes PDF e DOCX; cada serviço cuida apenas do desenho. */
record ComprovanteTexto(String titulo, String comanda, String data, List<Item> itens, String total,
                        List<Linha> pagamentos, String totalPago, String troco) {
    static final String NOME = "Restaurante";
    static final String COMPLEMENTO = "Self-service";
    static final String AVISO = "Comprovante de atendimento - não substitui documento fiscal.";
    // Mesmos tons de frontend/src/styles.scss.
    static final String BETERRABA = "2F0D21";
    static final String CINZA = "55605C";
    static final String LINHA = "D7DCDA";
    private static final Locale BRASIL = Locale.of("pt", "BR");

    record Item(String descricao, String detalhe, String valor) {}
    record Linha(String rotulo, String valor) {}

    static ComprovanteTexto de(ComprovanteResponse comprovante) {
        var venda = comprovante.venda();
        var data = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss").withZone(ZoneId.of("America/Sao_Paulo"))
                .format(venda.dataFinalizacao());
        var itens = comprovante.itens().stream().map(i -> new Item(i.descricao(),
                i.tipo() == TipoItem.PESO
                        ? i.pesoEmGramas() + " g x " + moeda(i.precoKg()) + "/kg"
                        : i.quantidade() + " un x " + moeda(i.precoUnitario()) + "/un",
                moeda(i.valor()))).toList();
        var pagamentos = venda.pagamentos().stream().map(p -> new Linha(rotulo(p.forma()), moeda(p.valor()))).toList();
        return new ComprovanteTexto("Comprovante de venda #" + venda.id(), "Comanda " + venda.numeroComanda(),
                "Finalizada em " + data + " (horário de Brasília)", itens, moeda(new BigDecimal(venda.total())),
                pagamentos, moeda(new BigDecimal(venda.totalPago())), moeda(new BigDecimal(venda.troco())));
    }

    static byte[] marca() throws IOException {
        try (var imagem = ComprovanteTexto.class.getResourceAsStream("/comprovante/marca.png")) {
            if (imagem == null) throw new IOException("Marca do comprovante ausente");
            return imagem.readAllBytes();
        }
    }

    private static String moeda(BigDecimal valor) {
        return "R$ " + new DecimalFormat("#,##0.00", DecimalFormatSymbols.getInstance(BRASIL)).format(valor);
    }

    private static String rotulo(FormaPagamento forma) {
        return switch (forma) {
            case DINHEIRO -> "DINHEIRO";
            case PIX -> "PIX";
            case CARTAO_CREDITO -> "CARTÃO DE CRÉDITO";
            case CARTAO_DEBITO -> "CARTÃO DE DÉBITO";
        };
    }
}
