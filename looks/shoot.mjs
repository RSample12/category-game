/** Photographs the 3D sets in sets.mjs into looks/art (or the set's own folder): node looks/shoot.mjs <folder of Kenney 3D packs> [name]. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { chromium } from 'playwright';
import { sets } from './sets.mjs';

const [models, only] = process.argv.slice(2);
const root = new URL('./', import.meta.url).pathname;
const { output } = await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: `${root}studio.js`, formats: ['es'], fileName: 'studio' } } }).then((r) => [r].flat()[0]);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.route('http://studio/**', (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<script type="module" src="/studio.js"></script>' });
  if (path === '/studio.js') return route.fulfill({ contentType: 'text/javascript', body: output[0].code });
  const file = path.replace('/models/', `${models}/`);
  return existsSync(file) ? route.fulfill({ body: readFileSync(file) }) : route.fulfill({ status: 404, body: '' });
});
await page.goto('http://studio/');
await page.waitForFunction('window.ready');
for (const [name, set] of Object.entries(sets)) {
  if (only && !name.startsWith(only)) continue;
  const url = await page.evaluate((s) => window.shoot(s), set);
  writeFileSync(`${root}${set.to ?? 'art'}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
