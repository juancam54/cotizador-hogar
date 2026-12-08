// Configuración de las pruebas automáticas.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.test.ts'] } });
