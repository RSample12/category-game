import { expect, test } from '@playwright/test';
import { deal, endTurn, startTurn } from './play.js';

const button = (page, name) => page.getByRole('button', { name });
const snap = async (page, name) => process.env.SNAPS && page.waitForTimeout(500).then(() => page.screenshot({ path: `${process.env.SNAPS}/${name}-${page.viewportSize().height}.png` }));

test.describe('on a phone that has never played', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('each player gets help on their first turn, then never again', async ({ page }) => {
    await page.goto('/');
    await deal(page);
    await button(page, /start my turn/).click();
    const help = page.getByRole('dialog', { name: 'Your first turn' });
    await expect(help).toBeVisible();
    await expect(help).toContainText('Ask Player 2 out loud');
    await expect(help).toContainText('Like “Is it a small dog?”');
    expect(await page.locator('.turn').evaluate((el) => el.inert)).toBe(true); // what's behind can't be reached
    await snap(page, 'help');
    await button(page, 'Got it').click();
    await expect(help).toHaveCount(0);
    await endTurn(page);
    await button(page, /start my turn/).click();
    await expect(help).toContainText('Ask Player 1 out loud');
    await page.keyboard.press('Escape');
    await endTurn(page);
    await button(page, /start my turn/).click();
    await expect(button(page, 'End turn')).toBeVisible();
    await expect(help).toHaveCount(0);

    await page.goto('/');
    await button(page, /^Home|Leave/).first().click();
    await button(page, 'Leave and go home').click();
    await deal(page);
    await button(page, /start my turn/).click();
    await expect(button(page, 'End turn')).toBeVisible();
  });
});

test('if the game breaks there is a way back, and the game is still there', async ({ page }) => {
  await page.goto('/');
  await deal(page);
  await page.evaluate(() => { Math.ceil = () => { throw new Error('on purpose'); }; });
  await button(page, /start my turn/).click();
  await expect(page.getByRole('heading', { name: 'Something broke' })).toBeVisible();
  await snap(page, 'crash');
  expect(await page.evaluate(() => window.tracked.filter((e) => e.name === 'crashed'))).toHaveLength(1);
  await button(page, 'Try again').click();
  await startTurn(page); // back on the pass screen, so nobody else sees the board
  await expect(button(page, 'End turn')).toBeVisible();

  await page.evaluate(() => { Math.ceil = () => { throw new Error('on purpose'); }; });
  await page.locator('.board .card').first().click();
  await button(page, 'Start fresh').click();
  await expect(button(page, /^One phone/)).toBeVisible();
});
