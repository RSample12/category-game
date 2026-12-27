import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { preview } from 'vite';
import { deal, endTurn, guess, startTurn } from './play.js';

/** Plays the real build, since the dev server has no copy to play from, with the headers Vercel sends. */
const button = (page, name) => page.getByRole('button', { name });
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json', 'utf8')).headers.at(-1).headers.map((h) => [h.key, h.value]));
let dist;
let server;
let site;
let signal; // 'good', 'none' (every request fails) or 'bad' (nothing ever arrives)

test.beforeAll(async () => {
  dist = mkdtempSync(join(tmpdir(), 'guesswork-'));
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--logLevel', 'error'], { env: { ...process.env, NODE_ENV: 'production', VERCEL_ENV: '', ASSET_LAB: '' } });
  const weather = {
    name: 'weather',
    configurePreviewServer: (s) => {
      s.middlewares.use((req, res, next) => (signal === 'good' ? next() : signal === 'none' && req.socket.destroy()));
    },
  };
  server = await preview({ logLevel: 'silent', build: { outDir: dist }, preview: { port: 0, headers }, plugins: [weather] });
  site = server.resolvedUrls.local[0];
});
test.afterAll(async () => {
  server.httpServer.closeAllConnections();
  await server.close();
  rmSync(dist, { recursive: true });
});
test.beforeEach(async ({ context, page }) => {
  signal = 'good';
  await context.route(/supabase\.co|_vercel/, (route) => route.abort());
  await page.goto(site);
  await page.evaluate(() => navigator.serviceWorker.ready);
});

test('without signal: a whole game on one phone, a refresh, and the rules', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  signal = 'none';
  await page.goto(site);
  const [, theirs] = await deal(page);
  await startTurn(page);
  await expect(button(page, 'End turn')).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('400 20px "Rammetto One"') && document.fonts.check('500 16px "Figtree Variable"'))).toBe(true);
  await endTurn(page);
  await page.reload();
  await startTurn(page);
  await endTurn(page);
  await startTurn(page);
  await guess(page, theirs);
  await expect(page.getByRole('heading', { name: 'Player 1 wins!' })).toBeVisible();

  await page.goto(`${site}rules`);
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('without signal, playing online says so', async ({ page }) => {
  signal = 'none';
  await page.goto(`${site}join?room=ABCD`);
  await expect(page.getByText('No connection. Check your internet and try again.')).toBeVisible();
});

test('on a bad connection the copy opens after a few seconds', async ({ page }) => {
  signal = 'bad';
  await page.goto(site, { timeout: 10000 });
  await expect(button(page, /^One phone/)).toBeVisible();
});

test('with signal, a new version shows right away, and only its own files are kept', async ({ page, context }) => {
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname)))).flat());
  expect(kept).toContain('/');
  expect(kept.filter((f) => /google|module|lab|share/.test(f))).toEqual([]);
  const change = (name, from, to) => {
    const file = join(dist, name);
    const before = readFileSync(file, 'utf8');
    expect(before).toContain(from);
    writeFileSync(file, before.replace(from, to));
    return () => writeFileSync(file, before);
  };
  const undo = [change('index.html', '<html ', '<html data-newer '), change('sw.js', '"id":"', '"id":"newer')];
  await page.goto(site);
  await expect(page.locator('html[data-newer]')).toHaveCount(1);

  // Its copy waits for the last tab with the old version, then replaces the old copy.
  const waiting = () => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
  await expect.poll(waiting).toBe(true);
  await page.close();
  const next = await context.newPage();
  await expect(async () => {
    await next.goto(site);
    expect(await next.evaluate(() => caches.keys())).toEqual([expect.stringContaining('newer')]);
  }).toPass();
  signal = 'none';
  await next.goto(site);
  await expect(next.locator('html[data-newer]')).toHaveCount(1);
  undo.forEach((f) => f());
});
