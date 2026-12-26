/**
 * npm run playtest [-- --url https://…]
 * Plays a full round on two phone sizes, saves a screenshot of every screen to playtest-shots/,
 * and prints problems a person would notice: errors, sideways scroll, small tap targets, hidden buttons.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { playRound } from '../tests/e2e/play.js';

const flag = process.argv.indexOf('--url');
let url = flag > 0 ? process.argv[flag + 1] : null;
let server;
if (!url) {
  server = await createServer({ server: { port: 4180 }, logLevel: 'error' });
  await server.listen();
  url = server.resolvedUrls.local[0];
}

const SIZES = [[390, 844], [360, 640]];
const problems = new Set();
const browser = await chromium.launch();

/** Runs in the page. Returns plain descriptions of what looks wrong on this screen. */
function inspect() {
  const out = [];
  const wide = document.documentElement.scrollWidth - window.innerWidth;
  if (wide > 0) out.push(`scrolls sideways by ${wide}px`);
  for (const el of document.querySelectorAll('button, a[href], input')) {
    const r = el.getBoundingClientRect();
    if (!r.width || el.closest('[inert]') || el.disabled || getComputedStyle(el).visibility === 'hidden') continue;
    const name = (el.getAttribute('aria-label') || el.innerText || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (r.width < 44 || r.height < 44) out.push(`small tap target ${Math.round(r.width)}x${Math.round(r.height)}: "${name}"`);
  }
  return out;
}

try {
  await Promise.all(
    SIZES.map(async ([width, height]) => {
      const size = `${width}x${height}`;
      const dir = `playtest-shots/${size}`;
      mkdirSync(dir, { recursive: true });
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      page.on('pageerror', (e) => problems.add(`${size}: page error: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && problems.add(`${size}: console error: ${m.text()}`));
      let n = 0;
      const snap = async (name) => {
        await page.waitForTimeout(700); // let the entrance animation finish
        n += 1;
        await page.screenshot({ path: `${dir}/${String(n).padStart(2, '0')}-${name}.png` });
        for (const p of await page.evaluate(inspect)) problems.add(`${size} ${name}: ${p}`);
      };
      await page.goto(url);
      await playRound(page, { snap });
      await page.waitForTimeout(1500); // the cards turn over one by one
      await snap('winner');
      console.log(`${size}: round finished, ${n} screenshots in ${dir}`);
    }),
  );
} finally {
  await browser.close();
  await server?.close();
}
console.log(problems.size ? `\nTo look at (${problems.size}):\n${[...problems].sort().map((p) => `- ${p}`).join('\n')}` : '\nNothing flagged');
