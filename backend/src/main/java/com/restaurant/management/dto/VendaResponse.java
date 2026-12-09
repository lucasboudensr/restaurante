package com.restaurant.management.dto;
import java.util.List;
import java.time.Instant;
import com.restaurant.management.entity.Venda;
public record VendaResponse(Long id, Integer numeroComanda, String total, String totalPago, String troco,
 Instant dataFinalizacao, List<FinalizarVendaRequest.Pagamento> pagamentos) {
 public static VendaResponse de(Venda v){return new VendaResponse(v.getId(),v.getComanda().getNumero(),
 v.getTotal().toPlainString(),v.getTotalPago().toPlainString(),v.getTroco().toPlainString(),v.getDataFinalizacao(),
 v.getPagamentos().stream().map(p->new FinalizarVendaRequest.Pagamento(p.getForma(),p.getValor())).toList());}
}
