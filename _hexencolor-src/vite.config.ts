/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// La carpeta publicada se llama "Hexencolors": las mayúsculas cuentan en la URL.
export default defineConfig({
  base: '/Hexencolors/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../Hexencolors',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
