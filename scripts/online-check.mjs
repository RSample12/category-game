/**
 * Plays an online game on two browsers against the REAL room server, using the built game.
 * Run after deploying the function: npm run build && node scripts/online-check.mjs [address]
 */
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.argv[2] ? null : await preview({ preview: { port: 4188 } });
const site = process.argv[2] ?? 'http://localhost:4188';
const browser = await chromium.launch();
const phone = async (name) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.addInitScript(() => localStorage.setItem('guesswork:helped', '1'));
  page.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
  page.on('websocket', (ws) => console.log(name, 'live channel', new URL(ws.url()).pathname));
  page.calls = 0;
  page.on('request', (r) => r.method() === 'POST' && r.url().includes('/functions/v1/rooms') && (page.calls += 1));
  return page;
};
const button = (p, name) => p.getByRole('button', { name });
const took = async (what, fn) => {
  const t = Date.now();
  await fn();
  console.log(`${what}: ${Date.now() - t} ms`);
};
const secret = async (p) => {
  const s = await p.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label', { timeout: 15000 });
  await button(p, 'Hide it').click();
  return s.replace('Your secret is ', '');
};
try {
  const [bo, priya] = [await phone('Bo'), await phone('Priya')];
  await bo.goto(site);
  await button(bo, /^Online/).click();
  await button(bo, 'Host a room').click();
  await bo.getByRole('textbox').fill('Bo');
  await button(bo, 'Open the room').click();
  await took('room opens', () => bo.getByRole('heading', { name: 'Your room' }).waitFor());
  await priya.goto(`${site}/${new URL(bo.url()).search}`);
  await priya.getByRole('textbox', { name: 'Your name' }).fill('Priya');
  await button(priya, /^Join/).click();
  await took('Bo sees Priya', () => bo.getByText('Priya', { exact: true }).waitFor());
  await bo.waitForTimeout(3000); // both live channels are up
  await button(bo, 'Deal').click();
  const [a, b] = [await secret(bo), await secret(priya)];
  const names = await bo.locator('.board .nm').allTextContents();
  await bo.locator('.board button', { hasText: names.find((n) => n !== b) }).first().click();
  await button(bo, /^Lock 1/).click();
  await took('turn reaches Priya', () => button(priya, 'End turn').waitFor());
  await button(priya, 'End turn').click();
  await took('turn reaches Bo', () => button(bo, 'End turn').waitFor());
  await bo.waitForTimeout(3300);
  await button(bo, 'Guess').click();
  await bo.locator('.board').getByRole('button', { name: b, exact: true }).click();
  await bo.getByRole('dialog').getByRole('button', { name: /guess/i }).click();
  await took('both see the winner', () => Promise.all([bo, priya].map((p) => p.getByRole('heading', { name: 'Bo wins!' }).waitFor({ timeout: 20000 }))));
  await button(priya, 'Rematch').click();
  await bo.getByText('Priya wants a rematch').waitFor();
  await button(bo, 'Rematch').click();
  await secret(bo);
  await secret(priya);
  const at = bo.calls;
  await bo.waitForTimeout(10000);
  console.log('requests in 10 idle seconds:', bo.calls - at);
  await priya.close();
  await took('Bo sees Priya is away', () => bo.getByText(/Priya’s phone is away/).waitFor({ timeout: 60000 }));
  await button(bo, /^Home/).click();
  await button(bo, 'Leave and go home').click();
  await bo.waitForTimeout(1500);
  console.log('OK', a !== b);
} finally {
  await browser.close();
  await server?.close();
}
process.exit(0);
