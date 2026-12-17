import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Docs unit tests use focused source components. Playwright and the package smoke checks exercise dist.
    alias: [{find: /^@loreschaeffer\/lyco-ui$/, replacement: fileURLToPath(new URL('./tests/unit/fixtures/docs-components.ts', import.meta.url))}],
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    css: {include: [/breakpoints\.module\.scss$/]},
  },
});
