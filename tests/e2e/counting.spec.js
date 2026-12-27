import { expect, test } from '@playwright/test';
import { deal, endTurn, guess, startTurn } from './play.js';

const finished = (page) => page.evaluate(() => (window.tracked ?? []).filter((e) => e.name === 'game_finished').length);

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

test('a best of three in a room is one game, counted by one phone', async ({ browser }, info) => {
  const { viewport, baseURL } = info.project.use;
  const button = (page, name) => page.getByRole('button', { name });
  const phone = async (name) => {
    const page = await (await browser.newContext({ viewport, baseURL })).newPage();
    await page.addInitScript((n) => localStorage.setItem('guesswork:name', n), name);
    return page;
  };
  const games = (page) => page.evaluate(() => (window.tracked ?? []).filter((e) => /^room_(started|rematch|finished)$/.test(e.name)).map((e) => `${e.name} ${e.rules} ${e.players}`));
  const secret = async (page) => {
    const label = await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
    await button(page, 'Hide it').click();
    return label.replace('Your secret is ', '');
  };
  const [bo, priya] = [await phone('Bo'), await phone('Priya')];
  await bo.goto('/');
  await button(bo, 'Online').click();
  await button(bo, 'Host a room').click();
  await expect(bo.getByRole('heading', { name: 'Your room' })).toBeVisible();
  await priya.goto(`/join?room=${new URL(bo.url()).searchParams.get('room')}`);
  await button(priya, /^Join/).click();
  await button(bo, /Duel|standing/).click();
  await bo.getByRole('radio', { name: /^Best of/ }).click();
  await button(bo, 'Back to the room').click();
  await button(bo, /^Deal/).click();
  // Bo wins both rounds. Priya starts the second.
  for (let round = 0; round < 2; round += 1) {
    const [, theirs] = [await secret(bo), await secret(priya)];
    if (round) await endTurn(priya);
    await guess(bo, theirs);
    if (!round) for (const page of [bo, priya]) await button(page, /next round|round 2/i).click();
  }
  await expect.poll(() => games(bo)).toEqual(['room_started bo3 2', 'room_finished bo3 2']);
  await bo.reload();
  await expect(button(bo, /Rematch/)).toBeVisible();
  expect(await games(bo)).toEqual([]);
  for (const page of [priya, bo]) await button(page, /Rematch/).click();
  await secret(bo);
  expect(await games(bo)).toEqual(['room_rematch bo3 2']);
  expect(await games(priya)).toEqual([]);
  await Promise.all([bo, priya].map((page) => page.context().close()));
});
