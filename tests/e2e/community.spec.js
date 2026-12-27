import { expect, test } from '@playwright/test';

/** Sharing with everyone, against the dev server's own community. A card says what its check should think (server/dev.js). */
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const snap = async (page, name) => {
  if (!process.env.SNAP) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${process.env.SNAP}/C-${page.viewportSize().height}-${name}.png` });
};
let n = 0;
const unique = (info) => `c${info.project.name.replace(/\W/g, '')}${Date.now()}${(n += 1)}`;
const CAMP = ['Tent', 'Campfire', 'Lantern', 'Smores', 'Canoe', 'Compass', 'Map', 'Bug Spray', 'Hammock', 'Cooler', 'Whistle'];
const word = (id) => id.slice(-8).replace(/\d/g, (d) => 'bcdfghjkmn'[d]); // a long number would look like a phone's
const camp = (id, name, ...cards) => ({ id: `own-${id}`, name, color: 'animals', icon: 'tent', cards: [...CAMP, word(id), ...cards] });
async function phone(browser, info, who, ...made) {
  const { viewport, baseURL } = info.project.use;
  const page = await (await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript(
    ([w, m]) => {
      window.devWho = w;
      localStorage.setItem('guesswork:all', '1'); // these parts are off for launch (src/lib/features.js)
      if (m.length && !sessionStorage.once) localStorage.setItem('guesswork:yours', JSON.stringify({ v: 1, made: m, saved: [] }));
      sessionStorage.once = 1;
    },
    [who, made],
  );
  await page.goto('/');
  return page;
}
async function openTab(page, name) {
  await button(page, /^See all/).click();
  await button(page, name).click();
}
async function signIn(page, name) {
  await button(page, 'Continue with Google').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await button(page, 'Done').click();
}
async function toChecks(page) {
  await button(page, 'Friends and account, something new').click();
  await button(page, /^To check: \d/).click();
  await button(page.getByRole('dialog'), /^To check: \d/).click();
}
const row = (page, name) => page.getByRole('listitem').filter({ hasText: name });

test('share with everyone; somebody else plays it, keeps it and reports it', async ({ browser }, info) => {
  const id = unique(info);
  const name = `Camp ${word(id)}`;
  const bo = await phone(browser, info, `bo${id}`, camp(id, name));
  await openTab(bo, 'Yours');
  await button(bo, new RegExp(`^${name}`)).click();
  await button(bo, 'Share').click();
  await expect(bo.getByText('Only people you send it to can see it now.')).toBeVisible();
  await snap(bo, 'share');
  await button(bo, 'Share with everyone').click();
  await expect(bo.getByRole('heading', { name: 'Share it with everyone' })).toBeVisible();
  await signIn(bo, 'Bo');
  await expect(bo.getByText('12 cards, by Bo')).toBeVisible();
  await snap(bo, 'ask');
  await button(bo, 'Share it').click();
  await expect(bo.getByRole('heading', { name: 'It’s in the community!' })).toBeVisible();
  await snap(bo, 'live');
  await button(bo, 'See it there').click();
  await expect(row(bo, name)).toContainText('By Bo');
  await expect(row(bo, name)).toContainText('Yours');

  const maya = await phone(browser, info, 'nobody');
  await openTab(maya, 'Community');
  await button(maya, 'New').click();
  await expect(row(maya, name)).toBeVisible();
  await snap(maya, 'list');
  await maya.getByRole('textbox', { name: 'Search the community' }).fill(name);
  await expect(maya.getByRole('listitem')).toHaveCount(1);
  await button(maya, `Save ${name}`).click();
  await expect(button(maya, `Save ${name}, saved by 1`)).toHaveAttribute('aria-pressed', 'true');
  await button(maya, new RegExp(`^${name}`)).click();
  await expect(maya.getByRole('dialog')).toContainText('12 cards, by Bo');
  await snap(maya, 'inside');
  await button(maya, `One phone, play ${name}`).click();
  await maya.reload(); // still there without the community having been looked at
  await expect(button(maya, `One phone, play ${name}`)).toBeVisible();
  await openTab(maya, 'Yours');
  await expect(row(maya, name)).toContainText('12 cards, by Bo');
  await expect(maya.getByRole('heading', { name: 'From friends' })).toHaveCount(0);

  await bo.reload();
  await openTab(bo, 'Yours');
  await expect(row(bo, name)).toContainText('12 cards, saved by 1 person');
  await expect(row(bo, name)).toContainText('Public');

  await button(maya, new RegExp(`^${name}`)).click();
  await button(maya, 'Report').click();
  await button(maya, 'Mean or hateful').click();
  await expect(maya.getByRole('heading', { name: 'Thanks for telling us' })).toBeVisible();
  await button(maya, 'Done').click();
  await expect(maya.getByRole('dialog')).toHaveCount(0);
});

test('playing one without saving it survives a refresh, and works in a room', async ({ browser }, info) => {
  const id = unique(info);
  const name = `Lake ${word(id)}`;
  const bo = await phone(browser, info, `bo${id}`, camp(id, name));
  await openTab(bo, 'Yours');
  await button(bo, new RegExp(`^${name}`)).click();
  await button(bo, 'Share').click();
  await button(bo, 'Share with everyone').click();
  await signIn(bo, 'Bo');
  await button(bo, 'Share it').click();
  await button(bo, 'Done').click();

  const maya = await phone(browser, info, 'nobody');
  await openTab(maya, 'Community');
  await button(maya, 'New').click();
  await button(maya, new RegExp(`^${name}`)).click();
  await button(maya, `One phone, play ${name}`).click();
  await button(maya, /^Deal \d cards/).click();
  await button(maya, 'Show my secret').waitFor();
  await maya.reload();
  await button(maya, 'Show my secret').click();
  await expect(maya.getByRole('img', { name: /^Your secret is / })).toBeVisible();

  const sam = await phone(browser, info, 'nobody');
  await openTab(sam, 'Community');
  await button(sam, 'New').click();
  await button(sam, new RegExp(`^${name}`)).click();
  await button(sam, `Online, play ${name}`).click();
  await sam.getByRole('textbox').first().fill('Sam');
  await button(sam, /room/i).first().click();
  await expect(sam.getByText(/^The room code is/)).toHaveCount(1);
  await expect(sam.getByText(name).first()).toBeVisible();
});

test('one card isn’t OK, another needs a closer look, and the owner decides', async ({ browser }, info) => {
  const id = unique(info);
  const [bad, odd] = [`Bad ${word(id)}`, `Odd ${word(id)}`];
  const bo = await phone(browser, info, `bo${id}`, camp(id, bad, 'Not ok Jake'), camp(`${id}b`, odd, 'Unsure Ann'));
  await openTab(bo, 'Yours');
  await button(bo, new RegExp(`^${bad}`)).click();
  await button(bo, 'Share').click();
  await button(bo, 'Share with everyone').click();
  await signIn(bo, 'Bo');
  await button(bo, 'Share it').click();
  await expect(bo.getByRole('heading', { name: 'One card can’t go public' })).toBeVisible();
  await expect(bo.locator('.slip .bad')).toHaveText('Not ok Jake');
  await snap(bo, 'no');
  await bo.keyboard.press('Escape');
  await button(bo.getByRole('dialog'), 'Back').click();
  await button(bo, new RegExp(`^${odd}`)).click();
  await button(bo, 'Share').click();
  await button(bo, 'Share with everyone').click();
  await button(bo, 'Share it').click();
  await expect(bo.getByRole('heading', { name: 'It’s being checked' })).toBeVisible();
  await snap(bo, 'wait');
  await button(bo, 'OK').click();
  await button(bo.getByRole('dialog'), 'Back').click();
  await expect(row(bo, bad)).toContainText('Needs a fix');
  await expect(row(bo, odd)).toContainText('Checking');
  await snap(bo, 'yours');

  await button(bo, new RegExp(`^${bad}`)).click();
  await button(bo, 'Share').click();
  await button(bo, 'See what to fix').click();
  await button(bo, 'Change the card').click();
  await expect(bo.locator('.maker')).toBeVisible();

  const owner = await phone(browser, info, `owner${id}`);
  await button(owner, 'Sign in').click();
  await signIn(owner, 'Me');
  await toChecks(owner);
  const item = owner.getByRole('listitem', { name: odd });
  await expect(item).toContainText('Could be somebody they know.');
  await expect(item.locator('mark')).toHaveText('Unsure Ann');
  await expect(item).toContainText('Whistle'); // every card can be read
  await snap(owner, 'checks');
  await button(item, 'Approve').click();
  await expect(item).toHaveCount(0);
  await expect(owner.getByRole('switch', { name: 'Community sharing' })).toHaveAttribute('aria-checked', 'true');

  await bo.goto('/');
  await openTab(bo, 'Yours');
  await expect(row(bo, odd)).toContainText('Public');
  await button(bo, new RegExp(`^${odd}`)).click();
  await button(bo, 'Share').click();
  await expect(bo.getByText('It’s public. Nobody has saved it yet.')).toBeVisible();
  await snap(bo, 'public');
  await button(bo, 'Take it down').click();
  await expect(bo.getByText('Only people you send it to can see it now.')).toBeVisible();
});

test('the community fits the smallest phone', async ({ browser }, info) => {
  const id = unique(info);
  const wide = 'WWWWWWWWWWWWWWWWWWWW';
  const page = await phone(browser, info, `owner${id}`, camp(id, wide), camp(`${id}b`, wide, 'Unsure WWWWWWWWWWWWW'));
  await page.setViewportSize({ width: 320, height: 568 });
  const check = async (where) => {
    await page.waitForTimeout(350);
    const bad = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('.slip button, .list button, .picker-top button')].filter((b) => b.offsetWidth && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => b.innerText),
      spills: [...document.querySelectorAll('.slip, .list, .row, .check, .pill, .seg button, .as-seen')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className || c.innerText),
    }));
    expect(bad, where).toEqual({ sideways: 0, small: [], spills: [] });
    if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/C-tiny-${where}.png` });
  };
  await openTab(page, 'Yours');
  const share = async (i) => {
    await page.getByRole('button', { name: /^W/ }).nth(i).click();
    await button(page, 'Share').click();
    await check('share');
    await button(page, 'Share with everyone').click();
    if (!i) await signIn(page, 'WWWWWWWWWWWWWW');
    await check('ask');
    await button(page, 'Share it').click();
    await button(page, i ? 'OK' : 'Done').waitFor();
    await check(i ? 'wait' : 'live');
    await button(page, i ? 'OK' : 'Done').click();
    await button(page.getByRole('dialog'), 'Back').click();
  };
  await share(0);
  await share(1);
  await check('yours');
  await button(page, 'Community').click();
  await button(page, 'New').click();
  await expect(page.getByText(wide).first()).toBeVisible();
  await check('list');
  await button(page, 'Back').click();
  await toChecks(page);
  await expect(page.getByText(wide).first()).toBeVisible();
  await check('checks');
});
