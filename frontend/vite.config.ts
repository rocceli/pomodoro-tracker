/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * The dev server proxies /api to Spring Boot, so the browser only ever talks to one origin and
 * there is no CORS in development. The nginx image built for docker compose does the same thing in
 * front of the production bundle, which keeps the two environments honest about the same thing.
 */
export default defineConfig({
  plugins: [tailwindcss(), react()],

  server: {
    port: 3000,
    strictPort: true,
    // Playwright starts this server itself, so E2E=1 keeps a browser window from opening too.
    open: !process.env.E2E,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },

  preview: {
    port: 4173,
    strictPort: true,
  },

  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // e2e/ is Playwright's; vitest would try to run those specs and fail on its missing globals.
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    css: false,
  },
});
