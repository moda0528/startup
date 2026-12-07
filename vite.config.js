import { defineConfig } from 'vite';

// Both HTTP APIs and live WebSocket connections use the Express development server.
export default defineConfig({
  server: {
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/ws': { target: 'ws://localhost:4000', ws: true },
    },
  },
});
