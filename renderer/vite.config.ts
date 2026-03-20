import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  // Electron loads `index.html` via `loadFile()` (file://), so absolute paths
  // like `/assets/...` won't resolve. Use relative asset URLs.
  base: './',
  build: {
    outDir: 'dist'
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true
  }
});

