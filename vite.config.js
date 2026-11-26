import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5211, strictPort: true, open: false },
  preview: { port: 5212, strictPort: true },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
  worker: { format: 'es' },
});
