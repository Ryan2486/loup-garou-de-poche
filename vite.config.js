import { defineConfig } from 'vite';

export default defineConfig({
  build: { outDir: 'dist' },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    testTimeout: 120000,
  },
});
