import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { devRooms } from './server/dev.js';

/**
 * The asset lab (/asset-lab) is a design tool, not part of the game. The dev server always has it.
 * Builds include it only on Vercel previews, or when asked with ASSET_LAB=1 (npm run build:lab).
 * Anything else, production included, builds the game alone, so it can't ship by accident.
 */
const withLab = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'preview' : process.env.ASSET_LAB === '1';

// Test versions talk to servers of their own, so trying something new never touches live games.
if (process.env.VERCEL_ENV === 'preview') {
  process.env.VITE_ROOMS ??= 'rooms-preview';
  process.env.VITE_PEOPLE ??= 'people-preview';
}

/**
 * Chat apps need full addresses for the share card in index.html (%SITE%). Previews point at
 * themselves, so a preview link shows its own card and not the live game's.
 */
const site =
  process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL
    ? `https://${process.env.VERCEL_BRANCH_URL}`
    : 'https://category-game-woad.vercel.app';
const shareCard = { name: 'share-card', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE%', site) } };

/** Puts the stylesheets after the loading cards in index.html, so those show without waiting for them. */
const loaderFirst = {
  name: 'loader-first',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { filename }) {
      if (!filename.endsWith('/index.html')) return html;
      const sheets = html.match(/ *<link rel="stylesheet"[^>]*>\n/g) ?? [];
      return sheets.reduce((h, link) => h.replace(link, ''), html).replace('  </body>', () => `${sheets.join('')}  </body>`);
    },
  },
};

// `base: './'` keeps the build portable (static hosts, subpaths, Vercel previews).
export default defineConfig({
  plugins: [react(), devRooms, shareCard, loaderFirst],
  base: './',
  ...(withLab && {
    build: { rollupOptions: { input: { main: 'index.html', lab: 'asset-lab.html' } } },
  }),
});
