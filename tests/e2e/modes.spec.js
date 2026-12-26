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
  await page.getByRole('button', { name: /^One phone/ }).click();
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

test('3 players: first to solve', async ({ page }) => {
  await page.goto('/');
  const [, second] = await deal(page, { players: 3, mode: 'First to solve' });
  await startTurn(page);
  await guess(page, second);
  await expect(page.getByRole('heading', { name: 'Player 1 wins!' })).toBeVisible();
});

test('3 players: all against one, all the way to the winner', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^One phone/ }).click();
  await page.getByRole('radio', { name: '3 players' }).click();
  await page.getByRole('radio', { name: /^All against one/ }).click();
  await snap(page, 'one-setup');
  await page.getByRole('button', { name: 'Deal the first secret' }).click();
  for (let round = 1; round <= 3; round += 1) {
    await page.getByRole('button', { name: 'Show my secret' }).click();
    const secret = (await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label')).replace('Your secret is ', '');
    await expect(page.getByText(`Round ${round} of 3`)).toBeVisible();
    if (round === 1) await snap(page, 'one-secret');
    await page.getByRole('button', { name: 'Hide it' }).click();
    if (round === 1) await snap(page, 'one-start');
    await startTurn(page);
    if (round === 1) {
      await ruleOut(page, 3, secret);
      await snap(page, 'one-turn');
      await page.getByRole('button', { name: 'Lock 3 and end turn' }).dblclick(); // the second tap must not end the next turn
      await expect(page.getByRole('heading', { name: 'Player 3' })).toBeVisible();
      await page.waitForTimeout(600);
      await expect(page.getByRole('heading', { name: 'Player 3' })).toBeVisible();
      await ruleOut(page, 1, secret);
      const wrong = (await page.locator('.board button:not([disabled]) .nm').allTextContents()).at(-1);
      const other = wrong === secret ? (await page.locator('.board button:not([disabled]) .nm').allTextContents()).at(-2) : wrong;
      await guess(page, other);
      await expect(page.getByText(`Player 3 guessed ${other}. Wrong, so Player 3 misses a turn.`)).toBeVisible();
      await snap(page, 'one-wrong');
      await page.reload();
      await startTurn(page);
    }
    await guess(page, secret);
    if (round < 3) {
      await expect(page.getByRole('heading', { name: new RegExp(`wins round ${round}!`) })).toBeVisible();
      await expect(page.locator('.secrets li')).toHaveCount(1); // the other secrets are still to come
      if (round === 1) await snap(page, 'one-round');
      await page.getByRole('button', { name: `Deal round ${round + 1}` }).click();
    }
  }
  await expect(page.getByRole('heading', { name: 'It’s a tie!' }).or(page.getByRole('heading', { name: /wins!$/ }))).toBeVisible();
  await snap(page, 'one-over');
  await expect(page.getByRole('button', { name: /^Rematch/ })).toBeVisible();
});
