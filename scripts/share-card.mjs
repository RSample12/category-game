/** Draws public/share-card.png, the picture chat apps show with a link to the game. Run: npm run share-card */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const data = (path, type) => `data:${type};base64,${readFileSync(new URL(path, root)).toString('base64')}`;
const svg = 'image/svg+xml';
const TILTS = [-7, 4, -3, 7];

const html = `<!doctype html><style>
@font-face{font-family:Title;src:url(${data('node_modules/@fontsource/rammetto-one/files/rammetto-one-latin-400-normal.woff2', 'font/woff2')})}
@font-face{font-family:Text;font-weight:300 900;src:url(${data('node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'font/woff2')})}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:#fff;text-align:center;background:url(${data('src/assets/rays.svg', svg)}) 50% -620px/1840px no-repeat #2a1866}
h1{margin:0;padding-top:34px;font:400 156px/170px Title}
p{margin:4px 0 0;font:800 44px/56px Text}
.row{position:absolute;inset:auto 0 -46px;display:flex;justify-content:center;gap:58px}
.one{position:relative;width:208px;height:352px}
.one img{position:absolute;left:4px;top:0;width:200px}
.one b{position:absolute;left:0;top:166px;width:184px;height:220px;border:12px solid #fff;border-radius:28px;background:#5a3fbf;box-shadow:0 10px 0 #1a0d45;font:400 118px/150px Title}
</style><h1>Guess Deck</h1><p>Everyone’s got a secret. Guess theirs first.</p><div class="row">${TILTS.map(
  (tilt, i) => `<div class="one"><img src="${data(`src/assets/critters/seat-${i + 1}.svg`, svg)}"><b style="transform:rotate(${tilt}deg)">?</b></div>`,
).join('')}</div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('public/share-card.png', root).pathname });
await browser.close();
console.log('Wrote public/share-card.png');
