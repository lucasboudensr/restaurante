import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Evita sobrecarga de CPU/memória ao carregar componentes Angular com jsdom.
    maxWorkers: 2
  }
});
