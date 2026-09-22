package com.restaurant.management.dto;

import java.util.List;

public record UsuarioAutenticadoResponse(String email, List<String> perfis) {
}
