package com.restaurant.management.config;

import java.time.Clock;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ClockConfig {
    @Bean
    Clock clock() {
        // O PostgreSQL guarda microssegundos; a mesma precisão evita que a resposta difira do valor gravado.
        return Clock.tick(Clock.systemUTC(), Duration.ofNanos(1_000));
    }
}
