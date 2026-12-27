/**
 * Draws the home screen icons, and public/share/*.png, the pictures chat apps show with a link. Which link gets which: share-previews.js.
 * Some apps cut a square from the middle, so what matters stays in the middle 630 px. Run: npm run share-cards
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { CakeIcon, DogIcon, FilmSlateIcon } from '@phosphor-icons/react/ssr';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = new URL('../', import.meta.url);
const data = (path, type) => `data:${type};base64,${readFileSync(new URL(path, root)).toString('base64')}`;
const svg = 'image/svg+xml';
const monster = (n) => `<img src="${data(`src/assets/critters/seat-${n}.svg`, svg)}">`;
const secret = (n, tilt) => `<div class="one">${monster(n)}<b style="rotate:${tilt}deg">?</b></div>`;
const category = (icon, color, tilt) => `<div class="card" style="rotate:${tilt}deg"><i style="background:${color}">${renderToStaticMarkup(createElement(icon, { weight: 'duotone', size: 150 }))}</i></div>`;
/** The name as it is on Home, one letter to a card. */
const logo = (small) => `<div class="logo ${small ? 'small' : ''}">${[...'Guesswork'].map((l) => `<i>${l}</i>`).join('')}</div>`;

const CARDS = {
  game: `${logo()}<p>Everyone’s got a secret. Guess theirs first.</p><div class="row four">${secret(1, -7)}${secret(2, 4)}${secret(3, -3)}${secret(4, 7)}</div>`,
  room: `${logo(true)}<h1>Come play!</h1><div class="row two">${secret(2, -6)}<em>vs</em>${secret(4, 6)}</div>`,
  friend: `${logo(true)}<h1>Be my friend?</h1><div class="ledge">${monster(2)}${monster(3)}</div>`,
  category: `${logo(true)}<h1>Made for you!</h1><div class="fan">${category(FilmSlateIcon, '#e6a8f5', -13)}${category(DogIcon, '#ffb56b', 13)}${category(CakeIcon, '#63e6c4', 0)}</div>`,
};

const page = (body) => `<!doctype html><style>
@font-face{font-family:Title;src:url(${data('node_modules/@fontsource/rammetto-one/files/rammetto-one-latin-400-normal.woff2', 'font/woff2')})}
@font-face{font-family:Text;font-weight:300 900;src:url(${data('node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'font/woff2')})}
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:#fff;text-align:center;background:url(${data('src/assets/rays.svg', svg)}) 50% -560px/1840px no-repeat #2a1866}
.logo{display:flex;gap:11px;justify-content:center;padding-top:44px;font:400 92px/1 Title}
.logo i{display:grid;place-items:center;width:1.18em;height:1.36em;border-radius:.24em;background:#fff;color:#2a1866;box-shadow:0 .1em 0 #1a0d45;font-style:normal;rotate:-4deg}
.logo i:nth-child(even){rotate:5deg}
.logo i:first-child{background:#63e6c4}
.logo i:nth-child(7){background:#ff7f8e}
.logo.small{gap:5px;padding-top:32px;font-size:36px}
h1{margin:0;padding-top:20px;font:400 72px/92px Title}
p{margin:26px 0 0;font:800 44px/56px Text}
.row{position:absolute;inset:auto 0 -62px;display:flex;justify-content:center}
.four{gap:58px}
.two{gap:36px;bottom:-30px;zoom:1.2}
.two em{align-self:center;font:400 62px/1 Title;padding-top:60px}
.one{position:relative;width:208px;height:352px}
.one img{position:absolute;left:4px;top:0;width:200px}
.one b{position:absolute;left:0;top:166px;width:208px;height:244px;border:12px solid #fff;border-radius:28px;background:#5a3fbf;box-shadow:0 10px 0 #1a0d45;font:400 118px/190px Title}
.ledge{position:absolute;left:50%;bottom:52px;translate:-50%;display:flex;align-items:flex-end;justify-content:center;gap:14px;width:600px;border-bottom:26px solid #fff;border-radius:0 0 18px 18px}
.ledge img{width:256px;display:block}
.fan{position:absolute;inset:auto 0 0}
.card{position:absolute;left:50%;bottom:44px;width:268px;height:322px;margin-left:-134px;padding:18px;border-radius:38px;background:#fff;color:#2a1866;box-shadow:0 10px 0 #1a0d45;transform-origin:50% 100%}
.card:nth-child(1){margin-left:-314px}
.card:nth-child(2){margin-left:46px}
.card i{display:grid;place-items:center;height:100%;border-radius:24px}
</style>${body}`;

mkdirSync(new URL('public/share/', root), { recursive: true });
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [name, body] of Object.entries(CARDS)) {
  await tab.setContent(page(body));
  await tab.evaluate(() => document.fonts.ready);
  const path = new URL(`public/share/${name}.png`, root).pathname;
  await tab.screenshot({ path });
  console.log(`Wrote public/share/${name}.png, ${Math.round(statSync(path).size / 1024)} KB`); // WhatsApp skips pictures over about 300 KB
}

// The home screen icon: the browser tab's own, filling the square. Phones round the corners themselves.
const icon = readFileSync(new URL('public/favicon.svg', root), 'utf8');
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  await tab.setViewportSize({ width: size, height: size });
  await tab.setContent(`<!doctype html><style>body{margin:0;background:#2a1866}body>svg{display:block;width:100vw;height:100vh}</style>${icon}`);
  await tab.screenshot({ path: new URL(`public/${name}.png`, root).pathname });
  console.log(`Wrote public/${name}.png`);
}
await browser.close();
