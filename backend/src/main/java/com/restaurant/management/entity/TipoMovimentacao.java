package com.restaurant.management.entity;
public enum TipoMovimentacao {
 ENTRADA, SAIDA, AJUSTE_ENTRADA, AJUSTE_SAIDA;
 public boolean entrada() { return this == ENTRADA || this == AJUSTE_ENTRADA; }
 public boolean ajuste() { return this == AJUSTE_ENTRADA || this == AJUSTE_SAIDA; }
}
