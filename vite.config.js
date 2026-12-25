import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // During development the browser talks to Vite, which forwards /api to Express.
  const proxy = { '/api': `http://127.0.0.1:${env.PORT || 3001}` };

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: {
      // three.js and the 3D scene load as their own chunk and are expected to be large.
      chunkSizeWarningLimit: 1600,
    },
  };
});
