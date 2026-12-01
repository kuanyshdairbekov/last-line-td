import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

// base: './' — сборка работает из любой папки (GitHub Pages, itch.io, Capacitor/Electron)
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000
  }
});
