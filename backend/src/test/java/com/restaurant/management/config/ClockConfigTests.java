package com.restaurant.management.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class ClockConfigTests {
    @Test void relogioUsaUtcEPrecisaoDoBanco() {
        var clock = new ClockConfig().clock();
        assertEquals(ZoneOffset.UTC, clock.getZone());
        for (int i = 0; i < 1_000; i++) assertEquals(0, clock.instant().getNano() % 1_000);
    }
}
