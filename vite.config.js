import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offline } from './offline.js';
import { devRooms } from './server/dev.js';
import { sharePreviews } from './share-previews.js';
import { trimIcons } from './trim-icons.js';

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
 * Chat apps need full addresses for the pictures they show (share-previews.js). Previews point at
 * themselves, so a preview link shows its own picture and not the live game's.
 */
const site =
  process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_BRANCH_URL
    ? `https://${process.env.VERCEL_BRANCH_URL}`
    : 'https://playguesswork.app';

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

/**
 * React goes in a file of its own. It only changes when it is updated, so somebody who comes back after
 * the game changed has it already.
 */
const manualChunks = (id) => (/node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'react' : undefined);

// `base: './'` keeps the build portable (static hosts, subpaths, Vercel previews).
export default defineConfig({
  plugins: [react(), devRooms, trimIcons, loaderFirst, sharePreviews(site), offline],
  base: './',
  build: {
    // The oldest browsers the game runs on. Updates of Vite raise their own choice, and that would shut out older phones.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    // Only pictures go inside the code, so they're there with the first paint. A font for letters nobody may need,
    // and sounds that wait for a tap anyway, shouldn't hold it up.
    assetsInlineLimit: (file) => (/\.(woff2?|mp3)$/.test(file) ? false : undefined),
    rollupOptions: {
      output: { manualChunks },
      ...(withLab && { input: { main: 'index.html', lab: 'asset-lab.html' } }),
    },
  },
});
