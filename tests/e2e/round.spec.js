import { expect, test } from '@playwright/test';
import { playRound } from './play.js';

test('two players can finish a round', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const { theirs } = await playRound(page);
  await expect(page.getByText(`Player 1 guessed ${theirs}.`)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Rematch/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the asset lab opens and every tab renders', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/asset-lab');
  for (const tab of ['Fonts', 'Icons', 'Characters', 'Motion', 'Sound', 'Textures']) {
    await page.getByRole('link', { name: tab }).click();
    await expect(page.getByRole('main', { name: tab }).getByRole('heading').first()).toBeVisible();
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(spill, `${tab} scrolls sideways`).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
