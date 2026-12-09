package com.restaurant.management.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RelatorioResponse(LocalDate inicio, LocalDate fim, BigDecimal faturamento,
        long clientesAtendidos, BigDecimal quilogramasComercializados, BigDecimal ticketMedio,
        List<Dia> vendasPorDia, List<Pagamento> pagamentos, List<Produto> produtos) {
    public record Dia(LocalDate dia, BigDecimal faturamento, long clientesAtendidos) {}
    public record Pagamento(String forma, BigDecimal valor) {}
    public record Produto(long produtoId, String descricao, long quantidade, BigDecimal valor) {}
}
