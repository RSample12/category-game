import { expect, test } from '@playwright/test';
import { deal, guess, startTurn } from './play.js';

const finished = (page) => page.evaluate(() => (window.tracked ?? []).filter((name) => name === 'game_finished').length);

test('a finished game is counted once, also when the winner screen is refreshed', async ({ page }) => {
  const over = page.getByRole('heading', { name: 'Player 1 wins!' });
  await page.goto('/');
  const [, theirs] = await deal(page);
  await startTurn(page);
  expect(await finished(page)).toBe(0);
  await guess(page, theirs);
  await expect(over).toBeVisible();
  expect(await finished(page)).toBe(1);

  await page.reload(); // the list starts empty again
  await expect(over).toBeVisible();
  await page.waitForTimeout(300);
  expect(await finished(page)).toBe(0);

  // The next game counts as usual.
  await page.getByRole('button', { name: /^Home/ }).click();
  const [, next] = await deal(page);
  await startTurn(page);
  await guess(page, next);
  await expect(page.getByRole('heading', { name: /wins!$/ })).toBeVisible();
  expect(await finished(page)).toBe(1);
});
