import { expect, test } from '@playwright/test';
import { endTurn, guess, ruleOut } from './play.js';

/** Two phones in one room, against the dev server's own room server (server/dev.js). SNAP=<folder> saves pictures. */
const snap = async (page, name) => {
  await page.waitForTimeout(500);
  if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/O-${page.viewportSize().height}-${name}.png` });
};
const button = (page, name) => page.getByRole('button', { name });
const code = (page) => new URL(page.url()).searchParams.get('room');

/** A second phone, with nothing shared with the first. */
async function phone(browser, page) {
  const context = await browser.newContext({ viewport: page.viewportSize(), isMobile: true, hasTouch: true, baseURL: new URL(page.url()).origin });
  return context.newPage();
}

async function open(page, name = 'Bo') {
  await page.goto('/');
  await button(page, 'Online').click();
  await snap(page, 'host-or-join');
  await button(page, 'Host a room').click();
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await snap(page, 'name');
  await button(page, 'Open the room').click();
  await expect(page.getByRole('heading', { name: 'Your room' })).toBeVisible();
  await snap(page, 'room-empty');
  return code(page);
}

async function seeSecret(page) {
  const label = await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
  await snap(page, 'secret');
  await button(page, 'Hide it').click();
  return label.replace('Your secret is ', '');
}

test('two phones: link, a whole game, a rematch, and goodbye', async ({ page: bo, browser }) => {
  const room = await open(bo);
  expect(room).toMatch(/^[A-Z]{4}$/);
  await expect(button(bo, 'Deal when a friend joins')).toBeDisabled();

  const priya = await phone(browser, bo);
  await priya.goto(`/join?room=${room}`);
  await expect(priya.getByRole('heading', { name: 'Bo wants to play!' })).toBeVisible();
  await priya.getByRole('textbox', { name: 'Your name' }).fill('Priya');
  await snap(priya, 'invite');
  await button(priya, 'Join Bo’s room').click();
  await expect(button(priya, /^Waiting for Bo/)).toBeDisabled();
  await expect(bo.getByText('Priya', { exact: true })).toBeVisible();
  await snap(bo, 'room-full');
  await snap(priya, 'room-guest');

  // The host changes the category; the friend sees it, and can look inside but not change it.
  await button(bo, /^Category/).click();
  await bo.getByRole('group', { name: 'Categories', exact: true }).getByRole('button').nth(3).click();
  const picked = await bo.getByRole('dialog').getByRole('heading').textContent();
  await snap(bo, 'pick');
  await button(bo, 'Play this one').click();
  await expect(button(priya, new RegExp(picked))).toBeVisible();

  await button(bo, 'Deal').click();
  const [a, b] = [await seeSecret(bo), await seeSecret(priya)];
  expect(a).not.toBe(b);

  // Bo's turn. Neither phone is ever told the other's secret.
  await expect(priya.getByRole('heading', { name: 'Bo’s turn' })).toBeVisible();
  const asked = priya.waitForResponse((r) => r.url().includes('__rooms'));
  const seen = (await (await asked).json()).room.game.secrets;
  expect(seen[0]).toBeNull();
  expect(seen[1]).toBeTruthy();
  await ruleOut(bo, 3, b);
  await snap(bo, 'my-turn');
  await snap(priya, 'their-turn');
  await endTurn(bo);
  await expect(bo.getByText('You ruled out 3 cards.')).toBeVisible();
  await expect(priya.locator('.flash')).toHaveText('Bo ruled out 3 cards. Your turn!');
  await snap(priya, 'your-turn');

  // A refresh on either phone comes back to the same place.
  await bo.reload();
  await expect(bo.getByRole('heading', { name: 'Priya’s turn' })).toBeVisible();
  await expect(bo.locator('.board .locked')).toHaveCount(3);
  await priya.reload();
  await expect(button(priya, 'End turn')).toBeVisible();

  // Holding shows only your own card.
  const peek = button(bo, 'Hold to see your secret card');
  const box = await peek.boundingBox();
  await bo.mouse.move(box.x + 40, box.y + 20);
  await bo.mouse.down();
  await expect(peek).toContainText(a);
  await bo.mouse.up();
  await expect(peek).not.toContainText(a);

  const wrong = (await priya.locator('.board .nm').allTextContents()).find((n) => n !== a);
  await guess(priya, wrong);
  await expect(bo.locator('.flash')).toHaveText(`Priya guessed ${wrong}. Wrong! Your turn!`);
  await expect(priya.getByText(`You guessed ${wrong}. Wrong!`)).toBeVisible();
  await bo.waitForTimeout(3300);
  await guess(bo, b);
  for (const p of [bo, priya]) {
    await expect(p.getByRole('heading', { name: 'Bo wins!' })).toBeVisible();
    await expect(p.locator('.secrets li')).toHaveCount(2);
    await expect(p.getByText('Bo, 1 win')).toBeAttached();
  }
  await snap(priya, 'over');
  await button(priya, 'Rematch').click();
  await expect(bo.getByText('Priya wants a rematch')).toBeVisible();
  await snap(bo, 'over-ready');
  await button(bo, 'Rematch').click();
  await seeSecret(bo);
  await seeSecret(priya);
  await expect(bo.getByRole('heading', { name: 'Priya’s turn' })).toBeVisible(); // the other player starts

  await button(priya, /^Home/).click();
  await snap(priya, 'leave');
  await button(priya, 'Leave and go home').click();
  await expect(priya.getByRole('heading', { name: 'Guesswork' })).toBeVisible();
  await expect(priya.locator('.foot').getByRole('button')).toHaveCount(2); // she has played: no How to play, and no game here to rematch
  expect(code(priya)).toBeNull();
  await expect(bo.getByText('Priya left. Someone else can join with the same link.')).toBeVisible();
  await snap(bo, 'left');
  await priya.context().close();
});

test('joining by code, a full room, a wrong code, and a room that closed', async ({ page: bo, browser }) => {
  const room = await open(bo);
  const sam = await phone(browser, bo);
  await sam.goto('/');
  await button(sam, 'Online').click();
  await button(sam, 'Not now').click();
  await expect(sam.getByRole('dialog')).toHaveCount(0);
  await button(sam, 'Online').click();
  await button(sam, 'Join a room').click();
  const box = sam.getByRole('textbox', { name: /^Room code/ });
  await box.fill('QQQQ');
  await expect(sam.getByText('There’s no open room with that code.')).toBeVisible();
  await snap(sam, 'code');
  await box.fill(room.toLowerCase());
  await button(sam, 'Join Bo’s room').click();
  await expect(sam.getByText('Player 2').or(sam.getByRole('textbox', { name: 'Your name' }))).toBeVisible();

  const fill = [];
  for (const name of ['Lee', 'Max']) {
    const page = await phone(browser, bo);
    await page.goto(`/join?room=${room}`);
    await page.getByRole('textbox', { name: 'Your name' }).fill(name);
    await button(page, 'Join Bo’s room').click();
    await expect(button(page, /^Waiting for Bo/)).toBeVisible();
    fill.push(page);
  }
  await expect(button(bo, 'Send the link')).toHaveCount(0); // no chairs left
  await expect(button(bo, 'Deal to all 4')).toBeEnabled();
  await snap(bo, 'room-four');
  const third = await phone(browser, bo);
  await third.goto(`/?room=${room}`);
  await expect(third.getByText('That room is full.')).toBeVisible();
  await button(third, 'Back').click();
  await expect(third.getByRole('heading', { name: 'Guesswork' })).toBeVisible();

  for (const page of fill) {
    await button(page, 'Back').click();
    await button(page, 'Leave and go home').click();
    await page.context().close();
  }
  await expect(button(bo, 'Deal')).toBeEnabled();
  // Everyone leaves: the link says so instead of hanging.
  await button(bo, 'Back').click();
  await button(bo, 'Leave and go home').click();
  await expect(sam.getByRole('heading', { name: 'Your room' })).toBeVisible();
  await button(sam, 'Back').click();
  await expect(sam.getByRole('heading', { name: 'Guesswork' })).toBeVisible();
  await third.goto(`/?room=${room}`);
  await expect(third.getByText('There’s no open room with that code.')).toBeVisible();
  await sam.context().close();
  await third.context().close();
});

test('losing signal: a move can be tried again, and the one-phone game underneath is untouched', async ({ page, browser }) => {
  // a one-phone game is on
  await page.goto('/');
  await button(page, /^One phone/).click();
  await button(page, /^Deal \d cards/).click();
  await expect(button(page, 'Show my secret')).toBeVisible();

  const host = await phone(browser, page);
  const room = await open(host);
  await page.goto(`/?room=${room}`);
  await page.getByRole('textbox', { name: 'Your name' }).fill('Priya');
  await button(page, 'Join Bo’s room').click();
  await button(host, 'Deal').click();
  await seeSecret(host);
  const mine = await seeSecret(page);
  await ruleOut(host, 2, mine);
  await host.route('**/__rooms', (r) => r.abort());
  await button(host, /^Lock 2/).click();
  await expect(host.getByText('No connection. Trying again…')).toBeVisible();
  await snap(host, 'offline');
  await expect(button(host, /^Lock 2/)).toBeVisible(); // nothing lost
  await host.unroute('**/__rooms');
  await expect(host.getByText('No connection. Trying again…')).toHaveCount(0);
  await button(host, /^Lock 2/).click();
  await expect(host.getByRole('heading', { name: 'Priya’s turn' })).toBeVisible();

  await button(page, /^Home/).click();
  await button(page, 'Leave and go home').click();
  await expect(button(page, 'Show my secret')).toBeVisible();
  await host.context().close();
});
