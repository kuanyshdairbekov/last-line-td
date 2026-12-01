import { defineConfig } from 'vite';

// base: './' — сборка работает из любой папки (GitHub Pages, itch.io, Capacitor/Electron)
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000
  }
});
