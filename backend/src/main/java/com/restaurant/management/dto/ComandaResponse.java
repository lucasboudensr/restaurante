package com.restaurant.management.dto;

import java.time.Instant;
import com.restaurant.management.entity.Comanda;
import com.restaurant.management.entity.StatusComanda;

public record ComandaResponse(Long id, Integer numero, StatusComanda status,
        Instant dataCriacao, Instant dataAtualizacao, Long versao) {
    public static ComandaResponse de(Comanda comanda) {
        return new ComandaResponse(comanda.getId(), comanda.getNumero(), comanda.getStatus(),
                comanda.getDataCriacao(), comanda.getDataAtualizacao(), comanda.getVersao());
    }
}
