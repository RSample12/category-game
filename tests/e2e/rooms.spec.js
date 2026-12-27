import { expect, test } from '@playwright/test';
import { endTurn, guess, ruleOut } from './play.js';

/** Every mode in a room, with 2 to 4 phones. SNAP=<folder> saves pictures. */
const button = (page, name) => page.getByRole('button', { name });
const snap = async (page, name) => {
  await page.waitForTimeout(600);
  if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/R-${page.viewportSize().height}-${name}.png` });
  const bad = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    small: [...document.querySelectorAll('main button')].filter((b) => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => b.innerText),
    spills: [...document.querySelectorAll('.tip, .turnbar, .foot, .who li, .option')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className || c.innerText),
  }));
  expect(bad, name).toEqual({ sideways: 0, small: [], spills: [] });
};
async function phone(browser, info, name) {
  const { viewport, baseURL } = info.project.use;
  const page = await (await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript((n) => localStorage.setItem('guesswork:name', n), name);
  return page;
}
/** A room with everyone in it. `mode` and `clock` are what the host taps. */
async function room(browser, info, names, mode, clock) {
  const pages = [];
  for (const name of names) pages.push(await phone(browser, info, name));
  const [host, ...guests] = pages;
  await host.goto('/');
  await button(host, 'Online').click();
  await button(host, 'Host a room').click();
  await expect(host.getByRole('heading', { name: 'Your room' })).toBeVisible();
  for (const page of guests) {
    await page.goto(`/join?room=${new URL(host.url()).searchParams.get('room')}`);
    await button(page, /^Join/).click();
    await expect(button(page, /^Waiting for/)).toBeVisible();
  }
  await expect(button(host, names.length > 2 ? `Deal to all ${names.length}` : /^Deal$/)).toBeEnabled();
  await button(host, /Duel|standing/).click();
  await host.getByRole('radio', { name: new RegExp(`^${mode}`) }).click();
  await expect(host.getByRole('radio', { name: new RegExp(`^${mode}`) })).toBeChecked();
  if (clock) {
    await button(host, /^Time/).click();
    await host.getByRole('radio', { name: clock }).click();
    await expect(button(host, new RegExp(`^Time.*${clock}`))).toBeVisible();
  }
  await snap(host, `setup-${mode.replace(/ /g, '')}`);
  await button(host, 'Back to the room').click();
  for (const page of guests) await expect(page.locator('.option.plain')).toContainText(mode);
  await snap(host, `lobby-${mode.replace(/ /g, '')}`);
  await snap(guests[0], `guest-${mode.replace(/ /g, '')}`);
  await button(host, /^Deal/).click();
  return pages;
}
async function secret(page) {
  const label = await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
  await button(page, 'Hide it').click();
  return label.replace('Your secret is ', '');
}
const close = (pages) => Promise.all(pages.map((p) => p.context().close()));
const wrongOf = async (page, ...not) => (await page.locator('.board .card:not(.locked) .nm').allTextContents()).find((n) => !not.includes(n));

test('last one standing with three: a knockout, a board to take, and the one who’s out watches', async ({ browser }, info) => {
  const pages = await room(browser, info, ['Bo', 'Priya', 'Sam'], 'Last one standing', '60 seconds');
  const [bo, priya, sam] = pages;
  await sam.getByText('Your secret', { exact: true }).waitFor();
  await snap(sam, 'secret-3');
  const [, b, c] = [await secret(bo), await secret(priya), await secret(sam)];
  await expect(priya.getByText('Answer Bo’s question.')).toBeVisible();
  await expect(sam.getByText('Bo is asking Priya.')).toBeVisible();
  await expect(sam.getByText('Your board. Priya is up next')).toBeVisible();
  await expect(sam.locator('.clock')).toBeVisible();
  await snap(sam, 'wait-3');
  await snap(bo, 'turn-3');
  await endTurn(bo);
  await expect(button(priya, 'End turn')).toBeVisible();
  await ruleOut(priya, 4, c);
  await endTurn(priya);
  await endTurn(sam);
  await guess(bo, b);
  await expect(bo.getByRole('heading', { name: 'Priya is out!' })).toBeVisible();
  await expect(sam.getByText(/^Bo guessed .*Priya is out!$/)).toBeVisible();
  await snap(bo, 'takeover');
  await snap(priya, 'choosing');
  await button(bo, /^Take Priya’s board/).click();
  await expect(button(sam, 'End turn')).toBeVisible();
  await expect(bo.locator('.board .locked')).toHaveCount(4);
  await expect(priya.getByText('You’re out', { exact: true })).toBeVisible();
  await expect(priya.locator('.standings li')).toHaveCount(2);
  await snap(priya, 'out');
  await endTurn(sam);
  await guess(bo, c);
  for (const page of pages) await expect(page.getByRole('heading', { name: 'Bo wins!' })).toBeVisible();
  await snap(sam, 'over-3');
  await button(sam, 'Rematch').click();
  await button(priya, 'Rematch').click();
  await expect(bo.getByText('Priya and Sam want a rematch')).toBeVisible();
  await snap(bo, 'rematch-3');
  await button(bo, 'Rematch').click();
  for (const page of pages) await secret(page);
  await expect(priya.locator('.board')).toBeVisible();

  // Priya starts this one. She walks out, and the other two play on.
  await button(priya, /^Home/).click();
  await expect(priya.getByText(/They play on without you/)).toBeVisible();
  await button(priya, 'Leave and go home').click();
  await expect(bo.locator('.flash')).toContainText('Priya left.');
  await expect(button(sam, 'End turn')).toBeVisible();
  await expect(bo.getByText('Answer Sam’s question.')).toBeVisible();
  await guess(sam, await wrongOf(sam));
  await expect(bo.getByText(/Sam guessed|You question/).or(button(bo, 'End turn')).first()).toBeVisible();
  await close(pages);
});

test('all against one with four: a shared board, a round each, and points', async ({ browser }, info) => {
  test.slow(); // four phones and a whole match: close to the usual 30 seconds
  const pages = await room(browser, info, ['Bo', 'Priya', 'Sam', 'Lee'], 'All against one');
  const [bo, priya, sam, lee] = pages;
  const a = await secret(bo);
  await expect(button(priya, 'End turn')).toBeVisible();
  await expect(lee.getByText('Priya is asking Bo.')).toBeVisible();
  await expect(lee.getByText('Your secret')).toHaveCount(0);
  await ruleOut(priya, 3, a);
  await snap(priya, 'one-asker');
  await snap(bo, 'one-holder');
  await endTurn(priya);
  for (const page of [bo, lee]) await expect(page.locator('.board .locked')).toHaveCount(3);
  await expect(button(sam, 'End turn')).toBeVisible();
  const wrong = await wrongOf(sam, a);
  await guess(sam, wrong);
  await expect(sam.getByText(`You guessed ${wrong}. Wrong! You miss a turn.`)).toBeVisible();
  await snap(sam, 'one-wrong');
  await expect(button(lee, 'End turn')).toBeVisible();
  await ruleOut(lee, 1, a);
  await guess(lee, a); // in the same turn
  for (const page of pages) await expect(page.getByRole('heading', { name: 'Lee wins round 1!' })).toBeVisible();
  await expect(bo.locator('.secrets li')).toHaveCount(1);
  await snap(bo, 'one-round');
  for (const page of pages) await button(page, 'Deal round 2').click();
  const b = await secret(priya);
  await expect(button(sam, 'End turn')).toBeVisible();
  // A refresh, for one who has no secret this round, comes back without one.
  await lee.reload();
  await expect(lee.getByText('Sam is asking Priya.')).toBeVisible();
  await guess(sam, b);
  for (const page of pages) await button(page, 'Deal round 3').click();
  await guess(lee, await secret(sam));
  for (const page of pages) await button(page, 'Deal round 4').click();
  await guess(bo, await secret(lee));
  for (const page of pages) await expect(page.getByRole('heading', { name: 'Lee wins!' })).toBeVisible();
  await snap(lee, 'one-over');

  // Leaving between games: the rest go back to the room to see who still plays.
  await button(sam, 'Leave room').click();
  await button(sam, 'Leave and go home').click();
  await button(priya, 'Back to the room').click();
  await expect(button(bo, 'Deal to all 3')).toBeVisible();
  await close(pages);
});

test('best of 3, and a speed duel', async ({ browser }, info) => {
  test.setTimeout(90000);
  const pages = await room(browser, info, ['Bo', 'Priya'], 'Best of 3');
  const [bo, priya] = pages;
  let [, b] = [await secret(bo), await secret(priya)];
  await guess(bo, b);
  for (const page of pages) await expect(page.getByRole('heading', { name: 'Bo wins round 1!' })).toBeVisible();
  await snap(priya, 'bo3-round');
  await button(priya, 'Deal round 2').click();
  await expect(bo.getByText('Priya is ready')).toBeVisible();
  await button(bo, 'Deal round 2').click();
  [, b] = [await secret(bo), await secret(priya)];
  await endTurn(priya);
  await guess(bo, b);
  for (const page of pages) await expect(page.getByRole('heading', { name: 'Bo wins!' })).toBeVisible();
  await expect(priya.getByText('Bo, 2 rounds')).toBeAttached();

  await button(priya, 'Change game').click();
  await button(bo, /Best of 3/).click();
  await bo.getByRole('radio', { name: /^Speed duel/ }).click();
  await expect(button(bo, /^Time each.*3 minutes/)).toBeVisible();
  await button(bo, 'Back to the room').click();
  await button(bo, /^Deal/).click();
  for (const page of pages) await secret(page);
  await expect(bo.locator('.clock')).toBeVisible();
  await expect(priya.locator('.clock')).toBeVisible();
  const [now, next] = (await button(bo, 'End turn').isVisible()) ? [bo, priya] : [priya, bo];
  await expect(now.locator('.clock')).toContainText(/2:5\d|3:00/);
  await snap(next, 'speed-wait');
  await endTurn(now);
  await expect(now.getByText(/You have (2:5\d|3:00) left/)).toBeVisible();
  // A refresh doesn't buy any time.
  await next.waitForTimeout(3000);
  await next.reload();
  await expect(next.locator('.clock')).toContainText(/2:5\d/);
  await snap(next, 'speed-turn');
  await close(pages);
});

test('the clock runs out: the turn ends, and what was ruled out is kept', async ({ browser }, info) => {
  test.setTimeout(90000);
  const pages = await room(browser, info, ['Bo', 'Priya'], 'Duel', '30 seconds');
  const [bo, priya] = pages;
  await secret(bo);
  await ruleOut(bo, 2, await secret(priya));
  await expect(priya.locator('.flash')).toHaveText('Time’s up! Bo ruled out 2 cards. Your turn!', { timeout: 35000 });
  await expect(bo.locator('.board .locked')).toHaveCount(2);
  // Priya's phone dies: Bo's ends her turn a few seconds after her clock does.
  await priya.context().close();
  await expect(button(bo, 'End turn')).toBeVisible({ timeout: 40000 });
  await expect(bo.locator('.flash')).toHaveText('Time’s up! Priya ruled nothing out. Your turn!');
  await bo.context().close();
});
