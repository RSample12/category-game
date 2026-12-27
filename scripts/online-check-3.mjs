/**
 * Three browsers against the REAL room server: last one standing with a clock, and a phone that goes away.
 * Run after online-check.mjs: npm run build && node scripts/online-check-3.mjs [folder for pictures]
 */
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4189 } });
const site = 'http://localhost:4189';
const browser = await chromium.launch();
const button = (p, name) => p.getByRole('button', { name });
const phone = async (name) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.addInitScript(() => localStorage.setItem('guesswork:helped', '1'));
  page.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
  await page.addInitScript((n) => localStorage.setItem('guesswork:name', n), name);
  return page;
};
const snap = (p, name) => process.argv[2] && p.screenshot({ path: `${process.argv[2]}/${name}.png` });
const secret = async (p) => {
  const s = await p.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label', { timeout: 20000 });
  await button(p, 'Hide it').click();
  return s.replace('Your secret is ', '');
};
try {
  const [bo, priya, sam] = await Promise.all(['Bo', 'Priya', 'Sam'].map(phone));
  await bo.goto(site);
  await button(bo, /^Online/).click();
  await button(bo, 'Host a room').click();
  await bo.getByRole('heading', { name: 'Your room' }).waitFor();
  for (const p of [priya, sam]) {
    await p.goto(`${site}/${new URL(bo.url()).search}`);
    await button(p, /^Join/).click();
    await button(p, /^Waiting for/).waitFor();
  }
  await button(bo, 'Deal to all 3').waitFor();
  await button(bo, /Last one standing/).click();
  await button(bo, /^Time/).click();
  await bo.getByRole('radio', { name: '30 seconds' }).click();
  await button(bo, /^Time.*30 seconds/).waitFor();
  await button(bo, 'Back to the room').click();
  await button(bo, /^Deal/).click();
  const secrets = [await secret(bo), await secret(priya), await secret(sam)];
  console.log('three different secrets:', new Set(secrets).size === 3);
  const t = Date.now();
  await button(priya, 'End turn').waitFor({ timeout: 45000 });
  console.log('Bo’s 30 seconds ran out after', Math.round((Date.now() - t) / 1000));
  await priya.context().close();
  await button(sam, 'Play on without').waitFor({ timeout: 90000 });
  await snap(sam, 'away');
  console.log('Sam sees Priya is away');
  await button(sam, 'Play on without').click();
  await snap(sam, 'without');
  await button(sam, 'Go on without Priya').click();
  await button(sam, 'End turn').waitFor({ timeout: 15000 });
  await bo.getByText('Answer Sam’s question.').waitFor();
  await snap(bo, 'after');
  console.log('OK: Sam and Bo play on');
  await button(sam, /^Home/).click();
  await button(sam, 'Leave and go home').click();
  await button(bo, 'Back').click(); // alone in the room: it closes
  await bo.waitForTimeout(1500);
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
