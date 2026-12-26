import { expect, test } from '@playwright/test';

/** Accounts and links, against the dev server's own (server/dev.js) and a stand-in for Google (lib/googleDev.js). */
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const NAMES = ['Mom', 'Dad', 'Grandma Jo', 'Uncle Ray', 'Aunt Lisa', 'Cousin Max', 'Biscuit', 'Coach B', 'Nana', 'Little Theo', 'Big Theo', 'Maya'];
const snap = async (page, name) => {
  if (!process.env.SNAP) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${process.env.SNAP}/A-${page.viewportSize().height}-${name}.png` });
};
let n = 0;
/** A phone with its own storage, somebody's Google account on it, and maybe a category. */
async function phone(browser, info, who, made) {
  const { viewport, baseURL } = info.project.use;
  const page = await (await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript(
    ([w, m]) => {
      window.devWho = w;
      if (m && !sessionStorage.once) localStorage.setItem('guesswork:yours', JSON.stringify({ v: 1, made: [m], saved: ['dogs'] }));
      sessionStorage.once = 1;
      navigator.share = async (x) => { window.shared = x; };
    },
    [who, made],
  );
  return page;
}
const family = (id, name = 'Our Family') => ({ id: `own-${id}`, name, color: 'people', icon: 'cake', cards: NAMES });
const unique = (info) => `${info.project.name.replace(/\W/g, '')}${Date.now()}${(n += 1)}`;
async function openYours(page) {
  await button(page, /^See all/).click();
  await button(page, 'Yours').click();
}

test('sign in to send a category; the friend keeps it without signing in', async ({ browser }, info) => {
  const id = unique(info);
  const bo = await phone(browser, info, `bo${id}`, family(id));
  await bo.goto('/');
  await openYours(bo);
  await expect(bo.getByText('Only on this phone')).toBeVisible();
  await snap(bo, 'yours-out');
  await button(bo, /^Our Family/).click();
  await snap(bo, 'inside');
  await button(bo, 'Send to a friend').click();
  await snap(bo, 'sign-in');
  await bo.evaluate(() => { window.realWho = window.devWho; window.devWho = 'blocked'; });
  await button(bo, 'Continue with Google').click();
  await expect(bo.getByText(/stopped the Google window/)).toBeVisible();
  await bo.evaluate(() => { window.devWho = 'closed'; });
  await button(bo, 'Continue with Google').click();
  await expect(bo.getByText(/stopped the Google window/)).toHaveCount(0); // changing your mind isn't an error
  await bo.evaluate(() => { window.devWho = window.realWho; });
  await button(bo, 'Continue with Google').click();
  await expect(bo.getByRole('heading', { name: 'What should friends see?' })).toBeVisible();
  await expect(button(bo, 'Done')).toBeDisabled();
  await bo.getByRole('textbox', { name: 'Your name' }).fill('Bo');
  await bo.getByRole('radio', { name: 'Purple' }).click();
  await snap(bo, 'name');
  await button(bo, 'Done').click();
  await expect(bo.getByRole('heading', { name: 'Send Our Family' })).toBeVisible();
  await button(bo, 'Send the link').click();
  await snap(bo, 'send');
  const { url } = await bo.evaluate(() => window.shared);
  expect(url).toMatch(/\/category\?gift=[a-z0-9]{10}$/);
  await bo.keyboard.press('Escape');
  await expect(bo.getByRole('dialog')).toHaveCount(1); // only the sheet closed

  const priya = await phone(browser, info, 'nobody');
  await priya.goto(url);
  await expect(priya.getByRole('heading', { name: 'Bo made a category for you' })).toBeVisible();
  await snap(priya, 'gift');
  await button(priya, 'See the cards').click();
  await expect(priya.getByRole('dialog').getByRole('listitem')).toHaveText(NAMES);
  await priya.keyboard.press('Escape');
  await button(priya, 'Keep it').click();
  await expect(button(priya, 'One phone, play Our Family')).toBeVisible();
  expect(new URL(priya.url()).search).toBe('');
  await priya.reload();
  await expect(button(priya, 'One phone, play Our Family')).toBeVisible();
  await openYours(priya);
  await expect(priya.getByText('12 cards, from Bo')).toBeVisible();
  await snap(priya, 'yours-friend');
  await button(priya, /^Our Family/).click();
  await expect(button(priya, 'Send to a friend')).toHaveCount(0); // not hers to send or change
  await button(priya.getByRole('dialog'), 'Back').click();
  await button(priya, 'Save Our Family').click(); // the heart takes it away, and gives it back
  await button(priya, /^Our Family/).click();
  await expect(priya.getByRole('dialog')).toHaveCount(0);
  await button(priya, 'Save Our Family').click();
  await button(priya, /^Our Family/).click();
  await expect(priya.getByRole('dialog', { name: 'Our Family' })).toBeVisible();

  // Opening your own link never swaps yours for a copy.
  await bo.goto(url);
  await expect(bo.getByRole('heading', { name: 'You made this one' })).toBeVisible();
  await button(bo, 'Play it').click();
  await openYours(bo);
  await expect(button(bo, 'Change Our Family')).toBeVisible();
  await snap(bo, 'yours-in');
});

test('two phones, one account: both have everything, and signing out empties the phone', async ({ browser }, info) => {
  const id = unique(info);
  const one = await phone(browser, info, id, family(id));
  const two = await phone(browser, info, id, family(`${id}b`, 'My Class'));
  for (const page of [one, two]) {
    await page.goto('/');
    await openYours(page);
    await button(page, 'Sign in').click();
    await button(page, 'Continue with Google').click();
    if (page === one) {
      await page.getByRole('textbox', { name: 'Your name' }).fill('Bo');
      await button(page, 'Done').click();
    }
    await expect(page.getByRole('dialog')).toHaveCount(0); // the second phone already knows the name
    await expect(page.getByText('Kept in your account.')).toBeVisible();
  }
  await expect(button(two, /^Our Family/)).toBeVisible();
  await one.reload();
  await openYours(one);
  await expect(button(one, /^My Class/)).toBeVisible();

  await button(two, 'Change Our Family').click();
  await button(two, 'Delete this category').click();
  await button(two, 'Delete it').click();
  await two.waitForTimeout(500);
  await one.reload();
  await openYours(one);
  await expect(button(one, /^My Class/)).toBeVisible();
  await expect(button(one, /^Our Family/)).toHaveCount(0);

  await button(one, 'Account').click();
  await snap(one, 'account');
  await button(one, 'Sign out').click();
  await expect(one.getByText('Only on this phone')).toBeVisible();
  await expect(button(one, /^My Class/)).toHaveCount(0);
  await button(one, 'Sign in').click();
  await button(one, 'Continue with Google').click();
  await expect(button(one, /^My Class/)).toBeVisible();

  // Deleting the account: this phone keeps its own copy, the other one finds out and does too.
  await button(one, 'Account').click();
  await button(one, 'Delete account').click();
  await snap(one, 'delete');
  await button(one, 'Delete my account').click();
  await expect(one.getByText('Only on this phone')).toBeVisible();
  await expect(button(one, /^My Class/)).toBeVisible();
  await two.reload();
  await openYours(two);
  await expect(two.getByText('Only on this phone')).toBeVisible();
  await expect(button(two, /^My Class/)).toBeVisible();
});

test('signing in from Home puts your monster there', async ({ browser }, info) => {
  const page = await phone(browser, info, unique(info));
  await page.goto('/');
  await snap(page, 'home-out');
  await button(page, 'Sign in').click();
  await button(page, 'Not now').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(page, 'Sign in').click();
  await button(page, 'Continue with Google').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Bo');
  await page.getByRole('radio', { name: 'Purple' }).click();
  await button(page, 'Done').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await snap(page, 'home-in');
  await page.reload();
  await button(page, 'Friends and account').click();
  await button(page, 'Account').click();
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue('Bo');
  await button(page, 'Sign out').click();
  await expect(button(page, 'Sign in')).toBeVisible(); // back on Home
});

test('reporting a link, and the owner taking it down', async ({ browser }, info) => {
  const id = unique(info);
  const bo = await phone(browser, info, `bo${id}`, family(id, `Bad ${id.slice(-6)}`));
  await bo.goto('/');
  await openYours(bo);
  await button(bo, /^Bad/).click();
  await button(bo, 'Send to a friend').click();
  await button(bo, 'Continue with Google').click();
  await bo.getByRole('textbox', { name: 'Your name' }).fill('Bo');
  await button(bo, 'Done').click();
  await button(bo, 'Send the link').click();
  const { url } = await bo.evaluate(() => window.shared);

  const priya = await phone(browser, info, 'nobody');
  await priya.goto(url);
  await button(priya, 'Report this category').click();
  await snap(priya, 'report');
  await button(priya, 'Never mind').click();
  await button(priya, 'Report this category').click();
  await button(priya, 'Mean or hateful').click();
  await expect(priya.getByRole('heading', { name: 'Thanks for telling us' })).toBeVisible();
  await snap(priya, 'reported');
  await button(priya, 'Go to the game').click();
  await expect(button(priya, 'Sign in')).toBeVisible();

  const owner = await phone(browser, info, `owner${id}`);
  await owner.goto('/');
  await button(owner, 'Sign in').click();
  await button(owner, 'Continue with Google').click();
  await owner.getByRole('textbox', { name: 'Your name' }).fill('Me');
  await button(owner, 'Done').click();
  await snap(owner, 'owner-home');
  await button(owner, 'Friends and account, something new').click();
  await button(owner, /^Reports: /).click();
  await snap(owner, 'owner-account');
  await button(owner, /^Reports to check/).click();
  const mine = owner.getByRole('heading', { name: `Bad ${id.slice(-6)}` });
  await expect(async () => {
    // The other screen size may be running this too, and its report can be first: look again later.
    if (await button(owner, 'Later').isVisible() && !(await mine.isVisible())) {
      await button(owner, 'Later').click();
      await button(owner, /^Reports to check/).click();
    }
    await expect(mine).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20000 });
  await expect(owner.getByRole('dialog')).toContainText('Mean or hateful');
  await snap(owner, 'owner-report');
  await button(owner, 'Take the link down').click();
  await expect(mine).toHaveCount(0);

  await priya.goto(url);
  await expect(priya.getByRole('heading', { name: 'This link doesn’t work anymore' })).toBeVisible();
  await bo.reload();
  await openYours(bo);
  await button(bo, /^Bad/).click();
  await button(bo, 'Send to a friend').click();
  await expect(button(bo, 'Link is off')).toBeDisabled();
  await snap(bo, 'link-off');
});

test('a link that is gone, and one opened in the middle of a game', async ({ browser }, info) => {
  const page = await phone(browser, info, 'x');
  await page.goto('/?gift=zzzzzzzzzz');
  await expect(page.getByRole('heading', { name: 'This link doesn’t work anymore' })).toBeVisible();
  await button(page, 'Go to the game').click();
  await button(page, /^One phone/).click();
  await button(page, /^Deal \d+ cards/).click();
  await expect(button(page, 'Show my secret')).toBeVisible();
  await page.goto('/?gift=zzzzzzzzzz');
  await button(page, 'Go to the game').click();
  await expect(button(page, 'Show my secret')).toBeVisible();
});

test('account sheets fit the smallest phone', async ({ browser }, info) => {
  const id = unique(info);
  const page = await phone(browser, info, id, { ...family(id), name: 'WWWWWWWWWWWWWWWWWWWW' });
  await page.setViewportSize({ width: 320, height: 568 });
  const check = async (where) => {
    const bad = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('.slip button, .mine button, .gift button')].filter((b) => b.offsetHeight < 44 || b.offsetWidth < 44).map((b) => b.innerText),
      spills: [...document.querySelectorAll('.slip, .gift, .mine, .face')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className),
    }));
    expect(bad, where).toEqual({ sideways: 0, small: [], spills: [] });
  };
  await page.goto('/');
  await openYours(page);
  await check('yours');
  await button(page, /^WWW/).click();
  await button(page, 'Send to a friend').click();
  await check('sign in');
  await button(page, 'Continue with Google').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('WWWWWWWWWWWWWW');
  await check('name');
  await button(page, 'Done').click();
  await button(page, 'Send the link').click();
  await check('send');
  const { url } = await page.evaluate(() => window.shared);
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'You made this one' })).toBeVisible();
  await check('gift');
});
