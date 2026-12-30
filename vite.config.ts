import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: `http://localhost:${Number(loadEnv(mode, process.cwd(), 'PORT').PORT) || 5050}`,
        // Preserve the browser's host so same-origin checks also work on alternate Vite ports.
        changeOrigin: false,
      },
    },
  },
}));
