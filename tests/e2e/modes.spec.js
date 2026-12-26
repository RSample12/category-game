import { expect, test } from '@playwright/test';
import { deal, endTurn, guess, ruleOut, startTurn } from './play.js';

const SNAP = process.env.SNAP; // a folder: save a picture of every new screen
const snap = (page, name) => SNAP && page.waitForTimeout(1200).then(() => page.screenshot({ path: `${SNAP}/M-${page.viewportSize().height}-${name}.png` }));

test('best of 3: rounds count, only the match is a win, and leaving in between asks first', async ({ page }) => {
  await page.goto('/');
  let [a, b] = await deal(page, { mode: 'Best of 3' });
  await startTurn(page);
  await guess(page, b);
  await expect(page.getByRole('heading', { name: 'Player 1 wins round 1!' })).toBeVisible();
  await snap(page, 'round');
  await page.getByRole('button', { name: /^Home/ }).click();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Deal round 2' }).click();
  for (let p = 0; p < 2; p += 1) {
    await page.getByRole('button', { name: 'Show my secret' }).click();
    const label = await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
    if (p === 0) a = label.replace('Your secret is ', '');
    else b = label.replace('Your secret is ', '');
    await page.getByRole('button', { name: /^Hide it/ }).click();
  }
  await expect(page.getByText('Round 2, turn 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'I’m Player 2, start my turn' })).toBeVisible();
  await startTurn(page);
  await endTurn(page);
  await startTurn(page);
  await guess(page, b);
  await expect(page.getByRole('heading', { name: 'Player 1 wins!' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Rounds won' }).getByRole('listitem').first()).toContainText('Player 1, 2 rounds');
  await expect(page.getByRole('button', { name: /^Rematch/ })).toBeVisible();
  await snap(page, 'match');
});

test('speed duel: a clock each that carries on, and running out loses', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /^Play / }).click();
  await page.getByRole('radio', { name: /^Speed duel/ }).click();
  await page.getByRole('button', { name: /^Time each/ }).click();
  await page.getByRole('radio', { name: '2 minutes' }).click();
  await page.getByRole('button', { name: /^Deal/ }).click();
  await page.clock.runFor(2000);
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: 'Show my secret' }).click();
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: /^Hide it/ }).click();
    await page.clock.runFor(1000);
  }
  await startTurn(page);
  await page.clock.runFor(50000);
  await expect(page.locator('.clock b')).toHaveText(/^1:(09|10)$/);
  if (SNAP) await page.screenshot({ path: `${SNAP}/M-${page.viewportSize().height}-speed.png` });
  await endTurn(page);
  await page.clock.runFor(1000);
  await expect(page.locator('.race .time').nth(0)).toHaveText(/2:00/);
  await expect(page.locator('.race .time').nth(1)).toHaveText(/1:(09|10)/);
  if (SNAP) await page.screenshot({ path: `${SNAP}/M-${page.viewportSize().height}-speedpass.png` });
  await startTurn(page);
  await endTurn(page);
  await page.clock.runFor(1000);
  await page.reload();
  await page.clock.runFor(1000);
  await startTurn(page);
  await page.clock.runFor(200);
  await expect(page.locator('.clock b')).toHaveText(/^1:(08|09|10)$/);
  await page.clock.runFor(71000);
  await expect(page.getByRole('heading', { name: 'Player 2 wins!' })).toBeVisible();
  await expect(page.getByText('Time’s up! Player 1’s clock ran out.')).toBeVisible();
});

test('one lie: call it, catch it, and bring a card back', async ({ page }) => {
  await page.goto('/');
  const [, theirs] = await deal(page, { mode: 'One lie' });
  await startTurn(page);
  await snap(page, 'lie-turn');
  await ruleOut(page, 2, theirs);
  await endTurn(page);
  await startTurn(page);
  await page.getByRole('button', { name: 'Call a lie' }).click();
  await snap(page, 'lie-call');
  await page.getByRole('button', { name: 'No, all true' }).click();
  await expect(page.getByText('Player 1 told the truth, so Player 2’s turn is over.')).toBeVisible();
  await startTurn(page);
  const back = page.getByRole('button', { name: /tap to bring back/ });
  await expect(back).toHaveCount(2);
  await back.first().click();
  await expect(back).toHaveCount(1);
  await page.getByRole('button', { name: 'Call a lie' }).click();
  await page.getByRole('button', { name: 'Yes, I lied' }).click();
  await expect(page.getByRole('button', { name: 'Call a lie' })).toHaveCount(0);
  await endTurn(page);
  await expect(page.getByText('Player 2 was caught lying and misses a turn.')).toBeVisible();
  await snap(page, 'lie-again');
  await expect(page.getByRole('button', { name: 'I’m Player 1, start my turn' })).toBeVisible();
});

test('3 players: first to solve', async ({ page }) => {
  await page.goto('/');
  const [, second] = await deal(page, { players: 3, mode: 'First to solve' });
  await startTurn(page);
  await guess(page, second);
  await expect(page.getByRole('heading', { name: 'Player 1 wins!' })).toBeVisible();
});
