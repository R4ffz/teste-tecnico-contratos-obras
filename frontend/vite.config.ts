import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Encaminha chamadas /api para a API Express em desenvolvimento.
      '/api': 'http://localhost:3333',
    },
  },
});
