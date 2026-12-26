import { expect, test } from '@playwright/test';
import { deal, startTurn } from './play.js';

/** Categories made on this phone, and saved ones. */
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const NAMES = ['Mom', 'Dad', 'Grandma Jo', 'Uncle Ray', 'Aunt Lisa', 'Cousin Max', 'Biscuit', 'Coach B', 'Nana', 'Little Theo', 'Big Theo', 'Maya'];
const paste = (page, text) =>
  page.getByRole('textbox').evaluate((el, t) => {
    const data = new DataTransfer();
    data.setData('text', t);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);

async function openYours(page) {
  await button(page, /^See all/).click();
  await button(page, 'Yours').click();
}
async function make(page, name = 'Our Family', cards = NAMES) {
  await openYours(page);
  await button(page, 'Make a category').click();
  await expect(button(page, 'Give it a name first')).toBeDisabled();
  await page.getByRole('textbox', { name: 'Name' }).fill(name);
  await page.getByRole('radio', { name: 'Blue' }).click();
  await page.getByRole('radio', { name: 'tent' }).click();
  await button(page, 'Next: add cards').click();
  await paste(page, cards.join('\n'));
}

test('make a category, play it, change it, delete it', async ({ page }) => {
  await page.goto('/');
  await make(page, 'Our Family', NAMES.slice(0, 10));
  await expect(button(page, 'Done')).toBeDisabled();
  const box = page.getByRole('textbox');
  await box.fill('mom');
  await box.press('Enter');
  await expect(page.getByText('mom is already in.')).toBeVisible();
  await box.fill('Big Theo');
  await box.press('Enter');
  await expect(box).toBeFocused();

  // A refresh in the middle loses nothing.
  await page.reload();
  await openYours(page);
  await button(page, /^Our Family Not finished. 1 more/).click();
  await button(page, 'Next: the 11 cards').click();
  await page.getByRole('textbox').fill('Maya'); // Done takes what is still being typed
  await expect(button(page, 'Done')).toBeDisabled();
  await page.getByRole('textbox').press('Enter');
  await button(page, 'Change Nana').click();
  await page.getByRole('textbox').fill('Nana Rose');
  await button(page, 'Done').click();
  const inside = page.getByRole('dialog', { name: 'Our Family' });
  await expect(inside.getByRole('listitem')).toHaveText([...NAMES.slice(0, 8), 'Nana Rose', ...NAMES.slice(9)]);
  await inside.getByRole('button', { name: 'Back' }).click();
  await button(page, 'Back').click();

  const deck = page.getByRole('radiogroup', { name: 'Category' });
  await expect(deck.getByRole('radio')).toHaveCount(41);
  await expect(deck.getByRole('radio').first()).toHaveAttribute('aria-label', 'Our Family');
  await expect(deck.getByRole('radio').first()).toBeChecked();
  const secrets = await deal(page, { players: 3 });
  for (const s of secrets) expect([...NAMES, 'Nana Rose']).toContain(s);
  await page.reload(); // the saved game knows its category again
  await startTurn(page);
  await expect(page.locator('.board .nm')).toHaveCount(12);
  await button(page, /^Home/).click();
  await button(page, 'Leave and go home').click();

  // Deleting the chosen one falls back to another, on Home and after a refresh.
  await openYours(page);
  await button(page, 'Change Our Family').click();
  await button(page, 'Delete this category').click();
  await button(page, 'Keep it').click();
  await button(page, 'Delete this category').click();
  await button(page, 'Delete it').click();
  await expect(page.getByText(/^Nothing yet/)).toBeVisible();
  await button(page, 'Back').click();
  await expect(deck.getByRole('radio')).toHaveCount(40);
  await expect(button(page, 'One phone, play Dog Breeds')).toBeVisible();
  await page.reload();
  await expect(button(page, 'One phone, play Dog Breeds')).toBeVisible();
});

test('saving with the heart: kept, first on Home, and easy to take back', async ({ page }) => {
  await page.goto('/');
  await button(page, /^See all/).click();
  await page.getByRole('radio', { name: 'Sea Creatures' }).click();
  const inside = page.getByRole('dialog');
  await inside.getByRole('button', { name: 'Save Sea Creatures' }).click();
  await inside.getByRole('button', { name: 'Back' }).click();
  await button(page, 'Back').click();
  const deck = page.getByRole('radiogroup', { name: 'Category' });
  await expect(deck.getByRole('radio')).toHaveCount(40);
  await expect(deck.getByRole('radio').first()).toHaveAttribute('aria-label', 'Sea Creatures');
  await expect(deck.getByRole('radio').first()).toHaveAttribute('data-d', /^-?0\.000$/); // it moved, and stayed in the middle
  await expect(button(page, 'One phone, play Sea Creatures')).toBeVisible();
  await page.reload();
  await openYours(page);
  const heart = button(page, 'Save Sea Creatures');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'false');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await heart.click();
  await button(page, 'Ours').click();
  await button(page, 'Yours').click();
  await expect(heart).toHaveCount(0);
});

test('one you made can be played online by a friend who doesn’t have it', async ({ page: bo, browser }) => {
  await bo.goto('/');
  await make(bo);
  await button(bo, 'Done').click();
  await bo.getByRole('dialog').getByRole('button', { name: /^Online/ }).click();
  await bo.getByRole('textbox').fill('Bo');
  await button(bo, 'Open the room').click();
  await expect(bo.getByRole('heading', { name: 'Your room' })).toBeVisible();
  const priya = await (await browser.newContext({ viewport: bo.viewportSize(), baseURL: new URL(bo.url()).origin })).newPage();
  await priya.goto(bo.url());
  await expect(priya.getByText('Our Family')).toBeVisible();
  await priya.getByRole('textbox').fill('Priya');
  await button(priya, /^Join/).click();
  await button(priya, /^Category/).click();
  await expect(priya.getByRole('dialog').getByRole('listitem')).toHaveText(NAMES);
  await expect(priya.getByRole('dialog').getByRole('button', { name: /^(Save|Change)/ })).toHaveCount(0);
  await button(priya, 'Back to the room').click();

  // The host can swap to one of ours and back. Nothing can be made or changed from in here.
  await button(bo, /^Category/).click();
  await expect(button(bo, 'Make a category')).toHaveCount(0);
  await button(bo, 'Ours').click();
  await bo.getByRole('radio', { name: 'Birds' }).click();
  await button(bo, 'Play this one').click();
  await expect(button(priya, /Birds/)).toBeVisible();
  await button(bo, /^Category/).click();
  await button(bo, 'Yours').click();
  await button(bo, /^Our Family/).click();
  await button(bo, 'Play this one').click();
  await expect(button(priya, /Our Family/)).toBeVisible();

  await button(bo, 'Deal').click();
  for (const p of [bo, priya]) {
    const label = await p.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
    expect(NAMES).toContain(label.replace('Your secret is ', ''));
    await button(p, /^Hide it/).click();
  }
  await priya.reload();
  await expect(priya.locator('.board').getByText('Grandma Jo')).toBeVisible();
  await button(priya, /^Home/).click();
  await button(priya, 'Leave and go home').click();
  await expect(priya.getByRole('radiogroup', { name: 'Category' }).getByRole('radio')).toHaveCount(40);
});

test('the longest names fit, and every button is big enough to tap', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const check = async (where) => {
    const bad = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && (b.offsetHeight < (b.matches('.card') ? 36 : 44) || b.offsetWidth < 43)).map((b) => b.ariaLabel ?? b.innerText),
      spills: [...document.querySelectorAll('.card, .face, .row b, .titlebar h1')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.innerText),
    }));
    expect(bad, where).toEqual({ sideways: 0, small: [], spills: [] });
  };
  const wide = Array.from({ length: 21 }, (_, i) => `WWWWWWWWWWWW${String.fromCharCode(65 + i)} MMMMMMMM`);
  await openYours(page);
  await check('yours, empty');
  await button(page, 'Make a category').click();
  await page.getByRole('textbox').fill('WWWWWWWWWWWWWWWWWWWW');
  await check('look');
  await button(page, 'Next: add cards').click();
  await paste(page, wide.join('\n'));
  await expect(page.getByText('All 21 cards are in.')).toBeVisible();
  await check('cards');
  await button(page, 'Done').click();
  await check('inside');
  await page.getByRole('dialog').getByRole('button', { name: 'Back' }).click();
  await check('yours');
  await button(page, 'Back').click();
  await check('home');
});
