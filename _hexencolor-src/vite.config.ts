/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// CSP propia (GitHub Pages no permite cabeceras). Solo en la versión compilada:
// en desarrollo Vite necesita scripts en línea y su websocket.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const csp = (): Plugin => ({
  name: 'hexencolor-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
});

// La carpeta publicada se llama "Hexencolors": las mayúsculas cuentan en la URL.
export default defineConfig({
  base: '/Hexencolors/',
  plugins: [react(), tailwindcss(), csp()],
  build: {
    outDir: '../Hexencolors',
    emptyOutDir: true,
    assetsDir: 'assets',
    // Nada incrustado como data: (la CSP solo permite fuentes y scripts propios).
    assetsInlineLimit: 0,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
