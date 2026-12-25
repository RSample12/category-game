import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * The asset lab (/asset-lab) is a design tool, not part of the game. The dev server always has it.
 * Builds include it only on Vercel previews, or when asked with ASSET_LAB=1 (npm run build:lab).
 * Anything else, production included, builds the game alone, so it can't ship by accident.
 */
const withLab = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'preview' : process.env.ASSET_LAB === '1';

// `base: './'` keeps the build portable (static hosts, subpaths, Vercel previews).
export default defineConfig({
  plugins: [react()],
  base: './',
  ...(withLab && {
    build: { rollupOptions: { input: { main: 'index.html', lab: 'asset-lab.html' } } },
  }),
});
