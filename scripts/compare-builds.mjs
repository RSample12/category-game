/**
 * Proves a refactor changed nothing players can see. Plays the same games, with the same "random" cards, through
 * two builds and compares every screen: the page's own markup and the picture, pixel by pixel.
 *
 *   node scripts/compare-builds.mjs <old dist> <new dist> [folder for pictures that differ]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { memoryDb } from '../server/dev.js';
import { handle } from '../server/rooms.js';
import { deal, endTurn, guess, ruleOut, startTurn } from '../tests/e2e/play.js';

const [oldDist, newDist, folder] = process.argv.slice(2);
/** What Vercel sends with every page, so a rule there that blocks part of the game shows up here. */
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json', 'utf8')).headers.at(-1).headers.map((h) => [h.key, h.value]));
const SIZES = [[390, 844], [360, 640]];

/** The same numbers in the same order, in place of real chance. Runs here and inside the page. */
const fixChance = () => {
  let x = 7;
  Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
  crypto.getRandomValues = (a) => a.map(() => Math.floor(Math.random() * 4294967296));
  crypto.randomUUID = () => `id-${Math.floor(Math.random() * 1e9)}`;
};

async function screens(dist, [width, height]) {
  const shots = new Map();
  const errors = [];
  const server = await preview({ logLevel: 'silent', build: { outDir: resolve(dist) }, preview: { port: 0, headers } });
  const site = server.resolvedUrls.local[0].replace(/\/$/, '');
  const browser = await chromium.launch();
  fixChance();
  const db = memoryDb();
  const phone = async (name) => {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(fixChance);
    await context.addInitScript(() => localStorage.setItem('guesswork:helped', '1'));
    if (name) await context.addInitScript((n) => localStorage.setItem('guesswork:name', n), name);
    // Online play goes to the real room logic, kept in memory here.
    await context.route(/supabase\.co|_vercel/, async (route) => {
      if (!route.request().url().includes('/rooms')) return route.abort();
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ headers });
      return route.fulfill({ headers, json: await handle(route.request().postDataJSON(), { db, notify: async () => {} }) });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => /Content Security Policy/.test(m.text()) && errors.push(m.text()));
    return page;
  };
  const snap = async (page, name) => {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(700); // timers that settle buttons, and the last of any motion
    const html = await page.evaluate(() => document.getElementById('root').innerHTML);
    const picture = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    // File names carry a fingerprint, so only the start of one can match.
    shots.set(name, { html: html.replace(/(assets\/[\w-]+?)-[\w-]{8}\.(\w+)/g, '$1.$2'), picture });
  };
  const button = (page, name) => page.getByRole('button', { name });

  // Home and everything around it.
  const a = await phone();
  await a.goto(site);
  await snap(a, 'home');
  await button(a, 'See all categories').click();
  await snap(a, 'list');
  await a.getByRole('group', { name: 'Themes' }).getByRole('button', { name: 'Animals' }).click();
  await snap(a, 'list-animals');
  await a.getByLabel('Search categories or cards').fill('pika');
  await snap(a, 'search');
  await a.getByLabel('Search categories or cards').fill('zzz');
  await snap(a, 'search-none');
  await button(a, 'Stop searching').click();
  await button(a, 'Yours').click();
  await snap(a, 'yours-empty');
  await button(a, 'Sign in').click();
  await snap(a, 'sign-in');
  await button(a, /Not now|Close/).first().click();
  await button(a, 'Make a category').click();
  await snap(a, 'maker');
  await button(a, 'Back').click();
  await button(a, 'Back').click();
  await button(a, 'Surprise me').click();
  await a.getByRole('radio', { checked: true }).click();
  await snap(a, 'inside');
  await a.locator('.heart').first().click();
  await snap(a, 'inside-saved');
  await button(a, 'Back').click();
  await snap(a, 'home-saved');
  await a.locator('.deck').evaluate((el) => el.scrollBy(1100, 0));
  await snap(a, 'home-swiped');
  await button(a, 'Online').click();
  await snap(a, 'online-sheet');
  await button(a, 'Join a room').click();
  await snap(a, 'join');
  for (const page of ['rules', 'about', 'privacy', 'feedback']) {
    await a.goto(`${site}/?`);
    await button(a, 'How to play').first().click();
    if (page !== 'rules') await a.getByRole('link', { name: new RegExp(page, 'i') }).first().click();
    await snap(a, page);
  }

  // One phone: a duel to the end, then the start of each way for 3 and 4.
  const b = await phone();
  await b.goto(site);
  const [, theirs] = await deal(b, { snap: (n) => snap(b, `duel-${n}`) });
  await snap(b, 'duel-handoff');
  await startTurn(b);
  await snap(b, 'duel-turn');
  await ruleOut(b, 3, theirs);
  await snap(b, 'duel-ruled-out');
  await b.locator('.board button.out').first().click();
  await snap(b, 'duel-undone');
  await endTurn(b);
  await snap(b, 'duel-handoff-2');
  await b.reload();
  await snap(b, 'duel-refreshed');
  await startTurn(b);
  await ruleOut(b, 1);
  await endTurn(b);
  await startTurn(b);
  await button(b, /^Home/).click();
  await snap(b, 'duel-leave');
  await b.locator('.btn').last().click();
  await guess(b, theirs, { snap: (n) => snap(b, `duel-${n}`) });
  await snap(b, 'duel-over');
  await button(b, /^Home/).click();
  await snap(b, 'home-rematch');
  for (const [players, mode] of [[3, 'Last one standing'], [4, 'First to solve'], [4, 'All against one']]) {
    const c = await phone();
    await c.goto(site);
    await c.evaluate(() => localStorage.clear());
    await c.reload();
    const at = `${players}-${mode.split(' ')[0]}`;
    await button(c, /^One phone/).click();
    await c.getByRole('radio', { name: `${players} players` }).click();
    await c.getByRole('radio', { name: new RegExp(`^${mode}`) }).click();
    await snap(c, `${at}-players`);
    await button(c, /^Deal/).click();
    await button(c, 'Show my secret').waitFor();
    await snap(c, `${at}-reveal`);
    await c.context().close();
  }

  // Three phones in a room: a knockout and a new board.
  const [bo, priya, sam] = [await phone('Bo'), await phone('Priya'), await phone('Sam')];
  await bo.goto(site);
  await button(bo, 'Online').click();
  await button(bo, 'Host a room').click();
  await bo.getByRole('heading', { name: 'Your room' }).waitFor();
  await snap(bo, 'room-alone');
  for (const p of [priya, sam]) {
    await p.goto(`${site}/?room=${new URL(bo.url()).searchParams.get('room')}`);
    await button(p, /^Join/).waitFor();
    if (p === sam) await snap(p, 'room-invite');
    await button(p, /^Join/).click();
    await button(p, /^Waiting for/).waitFor();
  }
  await button(bo, 'Deal to all 3').waitFor();
  await snap(bo, 'room-host');
  await snap(sam, 'room-guest');
  await button(bo, /standing/).click();
  await snap(bo, 'room-setup');
  await button(bo, 'Back to the room').click();
  await button(bo, /^Category/).click();
  await snap(bo, 'room-list');
  await button(bo, 'Back').click();
  await button(bo, /^Deal/).click();
  const secrets = [];
  for (const p of [bo, priya, sam]) {
    const label = await p.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
    secrets.push(label.replace('Your secret is ', ''));
    if (p === sam) await snap(p, 'room-secret');
    await button(p, 'Hide it').click();
  }
  await button(bo, 'End turn').waitFor();
  await bo.waitForTimeout(3300); // "Your turn!" goes away
  await snap(bo, 'room-my-turn');
  await snap(priya, 'room-their-turn');
  await ruleOut(bo, 2, secrets[1]);
  await endTurn(bo);
  await button(priya, 'End turn').waitFor();
  await priya.waitForTimeout(3300);
  await guess(priya, secrets[2]);
  await button(priya, /^Take Sam/).waitFor();
  await snap(priya, 'room-knockout');
  await button(sam, /^Home/).waitFor();
  await sam.waitForTimeout(4500);
  await snap(sam, 'room-out');
  await button(priya, 'Start fresh').click();
  await button(bo, 'End turn').waitFor();
  await guess(bo, secrets[1]);
  await button(bo, 'Rematch').waitFor();
  await snap(bo, 'room-won');
  await priya.getByRole('button', { name: 'Rematch' }).waitFor();
  await snap(priya, 'room-lost');

  await browser.close();
  await server.close();
  return { shots, errors };
}

const browser = await chromium.launch();
const judge = await browser.newPage();
/** How many pixels differ. The browser decodes the pictures, so this needs no image library. */
const pixels = (x, y) =>
  judge.evaluate(async (files) => {
    const [p, q] = await Promise.all(files.map(async (f) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${f}`)).blob());
      const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
      c.drawImage(image, 0, 0);
      return c.getImageData(0, 0, image.width, image.height).data;
    }));
    let n = p.length === q.length ? 0 : Infinity;
    for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n += 1;
    return n;
  }, [x.toString('base64'), y.toString('base64')]);

let bad = 0;
for (const size of SIZES) {
  const was = await screens(oldDist, size);
  const is = await screens(newDist, size);
  for (const e of is.errors) console.log('ERROR in the new build:', e);
  bad += is.errors.length;
  for (const [name, one] of was.shots) {
    const two = is.shots.get(name);
    const off = await pixels(one.picture, two.picture);
    if (one.html === two.html && off === 0) continue;
    bad += 1;
    console.log(`${size.join('x')} ${name}: ${one.html === two.html ? 'same markup' : 'MARKUP DIFFERS'}, ${off} pixels differ`);
    if (folder) {
      mkdirSync(folder, { recursive: true });
      for (const [side, s] of [['old', one], ['new', two]]) {
        writeFileSync(`${folder}/${size[1]}-${name}-${side}.png`, s.picture);
        writeFileSync(`${folder}/${size[1]}-${name}-${side}.html`, s.html.replaceAll('><', '>\n<'));
      }
    }
  }
  console.log(`${size.join('x')}: ${was.shots.size} screens compared`);
}
await browser.close();
console.log(bad ? `${bad} differences` : 'Identical');
process.exit(bad ? 1 : 0);
