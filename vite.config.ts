import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The production build is one self-contained HTML file that works when opened directly (file://).
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
