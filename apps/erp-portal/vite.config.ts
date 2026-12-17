import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Client-side rendered SPA (no SSR).
// `vite` (default) uses .env: the demo-esperia project on the local emulators.
// `vite build` and `vite --mode production` (npm run dev:prod) add .env.production: the real project.
// src/lib/environment.ts blocks a local dev server on the real project unless VITE_ALLOW_PROD=true.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
  },
});
