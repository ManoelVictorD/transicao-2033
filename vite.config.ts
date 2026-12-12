import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/transicao-2033/',
  plugins: [react(), tailwindcss()],
  build: {
    // Nada de asset embutido como data: URI: violaria a CSP
    // (`font-src 'self'`) e sujaria o console (baseline A39).
    assetsInlineLimit: 0,
  },
});
