package com.restaurant.management.dto;

public record LoginResponse(String token, String tipo, long expiraEmSegundos) {
}
