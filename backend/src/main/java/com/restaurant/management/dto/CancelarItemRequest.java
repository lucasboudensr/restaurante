package com.restaurant.management.dto;
import jakarta.validation.constraints.*;
public record CancelarItemRequest(@NotBlank @Size(max=500) String justificativa) { }
