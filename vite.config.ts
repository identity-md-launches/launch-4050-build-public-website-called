import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base: the export must work at a gateway subpath or an ENS name.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
