import { defineConfig } from 'vitest/config';

// Vitest owns tests/unit. The older rule tests in src/ still run on Node's own runner (npm test).
export default defineConfig({ test: { include: ['tests/unit/**/*.test.js'] } });
