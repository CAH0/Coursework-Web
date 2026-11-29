import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  },
  // Safari 13.1 — максимум для macOS High Sierra. Vite 4 по умолчанию
  // целится в Safari 14, поэтому цель задана явно.
  build: {
    target: 'safari13'
  },
  esbuild: {
    target: 'safari13'
  },
  optimizeDeps: {
    esbuildOptions: {
      target: 'safari13'
    }
  }
});
