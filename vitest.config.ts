/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/pond/core/**', 'src/pond/scenery/**', 'src/pond/koi/koi-steering.ts'],
      exclude: ['src/pond/scenery/lily-pads.ts', 'src/pond/core/canvas-paths.ts'],
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
  },
});
