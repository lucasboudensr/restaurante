package com.restaurant.management.dto;
import java.util.List;
public record ComprovanteResponse(VendaResponse venda, List<ItemComandaResponse> itens) {
 public ComprovanteResponse { itens = List.copyOf(itens); }
}
