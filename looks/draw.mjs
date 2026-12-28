/** Draws every look as a picture of Home and of a turn: node looks/draw.mjs <folder> [id]. */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { Avatar, Style } from '@dicebear/core/lite';
import { chromium } from 'playwright';
import { getCategory } from '../src/data/categories.js';
import { looks } from './looks.mjs';
import { worlds } from './worlds.mjs';

const [out, only] = process.argv.slice(2);
const need = createRequire(import.meta.url);
const json = (f) => JSON.parse(readFileSync(need.resolve(f), 'utf8'));
const data = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const root = new URL('../', import.meta.url).pathname;

let n = 0;
/** Two pictures on one page can use the same ids inside, so each gets its own. */
const own = (svg) => { n += 1; return svg.replace(/\bid="([^"]+)"/g, `id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`).replace(/href="#([^"]+)"/g, `href="#$1-${n}"`); };
const art = (f) => data(`${root}looks/art/${f}.png`, 'image/png');
const face = (style, seed) => own(new Avatar(new Style(json(`@dicebear/styles/${style}.json`)), { seed, ...(['sprouts', 'voxel-bot', 'clay', 'marbles', 'lorelei', 'shadows', 'thumbs'].includes(style) && { backgroundColor: ['transparent'] }) }).toString());
const icon = (set, name) => {
  const s = json(`@iconify-json/${set}/icons.json`);
  const i = s.icons[name];
  return own(`<svg class="i" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${i.width ?? s.width ?? 16} ${i.height ?? s.height ?? 16}">${i.body}</svg>`);
};
const VARIABLE = ['bricolage-grotesque', 'fredoka', 'rubik', 'unbounded', 'grandstander'];
const font = (name, f) => (VARIABLE.includes(f) ? ['wght'] : ['gaegu', 'courier-prime', 'skranji', 'saira-condensed'].includes(f) ? ['400', '700'] : ['400']).map((w) => `@font-face{font-family:${name};font-weight:${w === 'wght' ? '100 900' : w};src:url(${data(`${root}node_modules/${VARIABLE.includes(f) ? '@fontsource-variable' : '@fontsource'}/${f}/files/${f}-latin-${w}-normal.woff2`, 'font/woff2')})}`).join('');

const BASE = `*{box-sizing:border-box;margin:0}i{font-style:normal}.s{position:relative;width:390px;height:844px;overflow:hidden}.btn{display:grid;place-items:center;text-align:center}
.turn{position:relative;height:100%;display:flex;flex-direction:column;gap:12px;padding:18px 16px 24px}.turn header{display:flex;align-items:center;gap:14px}.turn header p,.tip{font:600 18px/22px B}
.turn .board{flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:8px}.turn .c{position:relative;display:grid;place-items:center;text-align:center;padding:4px}.turn footer{display:grid;grid-template-columns:1fr 1.5fr;gap:12px}.turn footer .btn{height:66px;font-size:22px}`;
const OUT = [1, 4, 6, 9, 13, 17];
const turn = (l) => `<div class="turn">${l.head ?? `<header>${l.face}<div><h1>Priya</h1><p>15 left, turn 3</p></div></header>`}<p class="tip">Ask Bo a yes/no question.</p><div class="board">${getCategory(l.cat).items.map((x, i) => `<span class="c${OUT.includes(i) ? ' out' : ''}"${l.rough ? ` data-rough="${OUT.includes(i) ? 'out' : 'cell'}"` : ''}>${x.name}</span>`).join('')}</div><footer><b class="btn guess"${l.rough ? ' data-rough="red"' : ''}>Guess</b><b class="btn end"${l.rough ? ' data-rough="blue"' : ''}>End turn</b></footer></div>`;

/** Runs in the page: hand-drawn outlines with Rough.js. */
const scribble = () => {
  const how = { card: { stroke: '#222', fill: '#fff', fillStyle: 'solid', roughness: 2, strokeWidth: 2 }, blue: { stroke: '#1f3bb3', fill: '#a9c4ff', hachureGap: 7, roughness: 2, strokeWidth: 2.4 }, red: { stroke: '#e0355f', fill: '#ffc2d0', hachureGap: 9, roughness: 2, strokeWidth: 2.4 }, cell: { stroke: '#1f3bb3', roughness: 1.4, strokeWidth: 1.5 }, out: { stroke: '#9aa3bd', fill: '#8e9ac4', hachureGap: 6, roughness: 3, strokeWidth: 1 } };
  for (const el of document.querySelectorAll('[data-rough]')) {
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('style', `position:absolute;left:0;top:0;width:${w}px;height:${h}px;z-index:-1;overflow:visible;margin:0`);
    svg.append(window.rough.svg(svg).rectangle(3, 3, w - 6, h - 6, { ...how[el.dataset.rough], seed: w + el.textContent.length }));
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.isolation = 'isolate';
    el.prepend(svg);
  }
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
for (const l of [...looks({ art, face, icon }), ...worlds({ art, icon })]) {
  if (only && l.id !== only) continue;
  for (const [name, body] of [['home', l.home()], ['turn', turn(l)]]) {
    await page.setContent(`<style>${Object.entries(l.fonts).map(([k, f]) => font(k, f)).join('')}${BASE}${l.css}</style><div class="s">${body}</div>`);
    if (l.rough) {
      await page.addScriptTag({ path: `${root}node_modules/roughjs/bundled/rough.js` });
      await page.evaluate(scribble);
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${l.id}-${name}.png` });
  }
}
await browser.close();
