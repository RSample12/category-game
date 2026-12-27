import { expect, test } from '@playwright/test';

/** Friends, against the dev server's own (server/dev.js) and a stand-in for Google (lib/googleDev.js). */
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const NAMES = ['Mom', 'Dad', 'Grandma Jo', 'Uncle Ray', 'Aunt Lisa', 'Cousin Max', 'Biscuit', 'Coach B', 'Nana', 'Little Theo', 'Big Theo', 'Maya'];
const snap = async (page, name) => {
  if (!process.env.SNAP) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${process.env.SNAP}/F-${page.viewportSize().height}-${name}.png` });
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
      localStorage.setItem('guesswork:all', '1'); // these parts are off for launch (src/lib/features.js)
      if (m && !sessionStorage.once) localStorage.setItem('guesswork:yours', JSON.stringify({ v: 1, made: [m], saved: ['dogs'] }));
      sessionStorage.once = 1;
      navigator.share = async (x) => { window.shared = x; };
    },
    [who, made],
  );
  return page;
}
const family = (id, name = 'Our Family') => ({ id: `own-${id}`, name, color: 'people', icon: 'cake', cards: NAMES });
const unique = (info) => `f${info.project.name.replace(/\W/g, '')}${Date.now()}${(n += 1)}`;
async function signUp(page, name, monster = 'Mint') {
  await button(page, 'Sign in').click();
  await button(page, 'Continue with Google').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await page.getByRole('radio', { name: monster, exact: true }).click();
  await button(page, 'Done').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
const openFriends = (page) => button(page, /^Friends and account/).click();
async function invite(page) {
  await openFriends(page);
  await button(page, 'Add a friend').click();
  await button(page, 'Send the invite').click();
  const { url } = await page.evaluate(() => window.shared);
  expect(url).toMatch(/\/friend\?friend=[a-z0-9]{10}$/);
  return url;
}

test('an invite, a category sent both ways, then removed', async ({ browser }, info) => {
  const id = unique(info);
  const bo = await phone(browser, info, `bo${id}`, family(id));
  await bo.goto('/');
  await signUp(bo, 'Bo');
  await openFriends(bo);
  await expect(bo.getByText(/^Nobody yet/)).toBeVisible();
  await snap(bo, 'empty');
  await button(bo, 'Back').click();
  const url = await invite(bo);
  await snap(bo, 'add');

  // Priya has never signed in: "Be friends" takes her through it and carries on.
  const priya = await phone(browser, info, `priya${id}`, family(`${id}p`, 'My Class'));
  await priya.goto(url);
  await expect(priya.getByRole('heading', { name: 'Bo wants to be friends' })).toBeVisible();
  await snap(priya, 'invite');
  await button(priya, 'Be friends').click();
  await button(priya, 'Not now').click();
  await expect(button(priya, 'Be friends')).toBeEnabled(); // changing your mind is fine
  await button(priya, 'Be friends').click();
  await button(priya, 'Continue with Google').click();
  await priya.getByRole('textbox', { name: 'Your name' }).fill('Priya');
  await priya.getByRole('radio', { name: 'Purple' }).click();
  await button(priya, 'Done').click();
  await expect(priya.getByRole('heading', { name: 'You and Bo are friends' })).toBeVisible();
  await snap(priya, 'friends-now');
  await button(priya, 'See your friends').click();
  await expect(button(priya, 'Bo')).toBeVisible();
  expect(new URL(priya.url()).search).toBe('');

  // From the category.
  await bo.goto('/');
  await button(bo, /^See all/).click();
  await button(bo, 'Yours').click();
  await button(bo, /^Our Family/).click();
  await button(bo, 'Share').click();
  await button(bo, 'Send to a friend').click();
  await expect(button(bo, 'Send a link instead')).toBeEnabled();
  await button(bo, 'Send to Priya').click();
  await expect(button(bo, 'Sent to Priya')).toBeVisible();
  await snap(bo, 'send');

  // It drops in on Home, once.
  await priya.goto('/');
  await expect(priya.getByText('Bo sent you Our Family')).toBeVisible();
  await snap(priya, 'note');
  await priya.reload();
  await expect(button(priya, 'Friends and account, something new')).toBeVisible();
  await expect(priya.getByText('Bo sent you Our Family')).toHaveCount(0);
  await openFriends(priya);
  await snap(priya, 'list');
  await button(priya, 'Bo').click();
  await snap(priya, 'friend');
  await button(priya.getByRole('dialog'), 'Open Our Family').click();
  await expect(priya.getByRole('heading', { name: 'Bo made a category for you' })).toBeVisible();
  await button(priya, 'Keep it').click();
  await expect(button(priya, 'One phone, play Our Family')).toBeVisible();
  await expect(button(priya, 'Friends and account')).toBeVisible(); // nothing new left

  // From the friend. Only what she made herself can be sent.
  await openFriends(priya);
  await button(priya, 'Bo').click();
  await button(priya, 'Send a category').click();
  await expect(priya.getByRole('dialog').getByRole('listitem')).toHaveCount(1);
  await button(priya, 'Send My Class').click();
  await expect(button(priya, 'Sent My Class')).toBeVisible();
  await snap(priya, 'send-to');
  await button(priya, 'Back').last().click();
  await button(priya, 'Remove').click();
  await snap(priya, 'remove');
  await button(priya, 'Remove').click();
  await expect(priya.getByText(/^Nobody yet/)).toBeVisible();
  await bo.goto('/');
  await openFriends(bo);
  await expect(bo.getByText(/^Nobody yet/)).toBeVisible();
  await expect(bo.getByText('My Class')).toHaveCount(0);
});

test('an old invite, your own, and somebody you blocked', async ({ browser }, info) => {
  const id = unique(info);
  const bo = await phone(browser, info, `bo${id}`);
  await bo.goto('/');
  await signUp(bo, 'Bo');
  const old = await invite(bo);
  await button(bo, 'Get a new link').click();
  await expect(bo.getByText(/^Here’s a new link/)).toBeVisible();
  await button(bo, 'Send the invite').click();
  const { url } = await bo.evaluate(() => window.shared);
  expect(url).not.toBe(old);
  await bo.goto(url);
  await button(bo, 'Be friends').click();
  await expect(bo.getByRole('heading', { name: 'This is your own invite' })).toBeVisible();

  const sam = await phone(browser, info, `sam${id}`);
  await sam.goto(old);
  await expect(sam.getByRole('heading', { name: 'This invite doesn’t work anymore' })).toBeVisible();
  await sam.goto('/');
  await signUp(sam, 'Sam', 'Pink');
  await sam.goto(url);
  await button(sam, 'Be friends').click();
  await expect(sam.getByRole('heading', { name: 'You and Bo are friends' })).toBeVisible();

  await bo.goto('/');
  await openFriends(bo);
  await button(bo, 'Sam').click();
  await button(bo, 'Block').click();
  await button(bo, 'Block').click();
  await expect(bo.getByText(/^Nobody yet/)).toBeVisible();
  await sam.goto(url);
  await button(sam, 'Be friends').click();
  await expect(sam.getByRole('heading', { name: 'This invite doesn’t work anymore' })).toBeVisible();
});

test('friends fit the smallest phone', async ({ browser }, info) => {
  const id = unique(info);
  const wide = 'WWWWWWWWWWWWWW';
  const bo = await phone(browser, info, `bo${id}`, { ...family(id), name: 'WWWWWWWWWWWWWWWWWWWW' });
  const page = await phone(browser, info, `p${id}`, { ...family(`${id}p`), name: 'WWWWWWWWWWWWWWWWWWWW' });
  await page.setViewportSize({ width: 320, height: 568 });
  const check = async (where) => {
    await page.waitForTimeout(350);
    const bad = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('.slip button, .friends button, .gift button, .drop button')].filter((b) => b.offsetHeight < 44 || b.offsetWidth < 44).map((b) => b.innerText),
      spills: [...document.querySelectorAll('.slip, .slip .row, .gift, .friends, .friends .row, .mine, .drop')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className),
    }));
    expect(bad, where).toEqual({ sideways: 0, small: [], spills: [] });
    if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/F-tiny-${where}.png` });
  };
  await bo.goto('/');
  await signUp(bo, wide);
  const url = await invite(bo);
  await page.goto('/');
  await signUp(page, wide);
  await page.goto(url);
  await expect(button(page, 'Be friends')).toBeVisible();
  await check('invite');
  await button(page, 'Be friends').click();
  await expect(button(page, 'See your friends')).toBeVisible();
  await bo.goto('/');
  await openFriends(bo);
  await button(bo, wide).click();
  await button(bo, 'Send a category').click();
  await button(bo, /^Send W/).click();
  await expect(button(bo, /^Sent W/)).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.drop')).toBeVisible();
  await check('note');
  await openFriends(page);
  await check('list');
  await button(page, wide).click();
  await check('friend');
  await button(page, 'Send a category').click();
  await check('send-to');
  await button(page, 'Back').last().click();
  await button(page, 'Block').click();
  await check('block');
});
