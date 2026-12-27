import { expect, test } from '@playwright/test';

/** What the game looks like with src/lib/features.js as it ships. */
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const CARDS = ['Mom', 'Dad', 'Grandma Jo', 'Uncle Ray', 'Aunt Lisa', 'Cousin Max', 'Biscuit', 'Coach B', 'Nana', 'Little Theo', 'Big Theo', 'Maya'];
const snap = async (page, name) => {
  if (process.env.SNAPS) await page.screenshot({ path: `${process.env.SNAPS}/launch-${name}-${page.viewportSize().width}.png` });
};
async function phone(browser, info, who, made) {
  const { viewport, baseURL } = info.project.use;
  const page = await (await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript(
    ([w, m]) => {
      window.devWho = w;
      if (m && !sessionStorage.once) localStorage.setItem('guesswork:yours', JSON.stringify({ v: 1, made: [m], saved: [] }));
      sessionStorage.once = 1;
    },
    [who, made],
  );
  await page.goto('/');
  return page;
}
async function openYours(page) {
  await button(page, /^See all/).click();
  await button(page, 'Yours').click();
}

test('signing in is only on Yours, and only saves your categories', async ({ browser }, info) => {
  const id = `launch${info.project.name.replace(/\W/g, '')}${Date.now()}`;
  const asked = [];
  const one = await phone(browser, info, id, { id: `own-${id}`, name: 'Our Family', color: 'people', icon: 'cake', cards: CARDS });
  one.on('request', (r) => r.url().endsWith('/__people') && asked.push(r.postDataJSON().op));
  await expect(button(one, 'Sign in')).toHaveCount(0);
  await snap(one, 'home');
  await openYours(one);
  await expect(button(one, 'Community')).toHaveCount(0);
  await button(one, /^Our Family/).click();
  await expect(button(one, 'Share')).toHaveCount(0);
  await expect(button(one.getByRole('dialog'), 'Change Our Family')).toBeVisible();
  await snap(one, 'inside');
  await button(one.getByRole('dialog'), 'Back').click();
  await button(one, 'Sign in').click();
  await snap(one, 'signin');
  await button(one, 'Continue with Google').click();
  await expect(one.getByRole('dialog')).toHaveCount(0); // no name to pick
  await expect(one.getByText('Kept in your account.')).toBeVisible();
  await snap(one, 'yours');

  const two = await phone(browser, info, id);
  await openYours(two);
  await button(two, 'Sign in').click();
  await button(two, 'Continue with Google').click();
  await expect(button(two, /^Our Family/)).toBeVisible();

  await button(one, 'Account').click();
  await snap(one, 'account');
  await button(one, 'Sign out').click();
  await expect(one.getByText('Only on this phone')).toBeVisible();
  await expect(button(one, /^Our Family/)).toHaveCount(0);

  await button(two, 'Account').click();
  await button(two, 'Delete account').click();
  await button(two, 'Delete my account').click();
  await expect(two.getByText('Only on this phone')).toBeVisible();
  await expect(button(two, /^Our Family/)).toBeVisible();
  expect(asked.filter((op) => !['hello', 'sync'].includes(op))).toEqual([]);
});

test('old links just open the game, and the pages don’t mention what’s off', async ({ browser }, info) => {
  const page = await phone(browser, info, 'x');
  for (const link of ['/category?gift=abcdefghij', '/friend?friend=abcdefghij']) {
    await page.goto(link);
    await expect(button(page, /^One phone/)).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
  }
  for (const name of ['rules', 'privacy']) {
    await page.goto(`/${name}`);
    const text = await page.locator('.help').allInnerTexts();
    expect(text.join(' ')).not.toMatch(/community|invite link|add a friend|share with everyone|your monster/i);
  }
});
