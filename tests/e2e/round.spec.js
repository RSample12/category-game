import { expect, test } from '@playwright/test';
import { deal, endTurn, guess, playRound, ruleOut, startTurn } from './play.js';

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('category-detectives:v2')));

test('two players can finish a round', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const { theirs } = await playRound(page);
  await expect(page.getByText(`Player 1 guessed ${theirs}.`)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Rematch/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the last card: guessing it waits a turn, and a miss loses a duel', async ({ page }) => {
  await page.goto('/');
  const [, theirs] = await deal(page);
  await startTurn(page);
  const names = await page.locator('.board .nm').allTextContents();
  const keep = names.find((n) => n !== theirs);
  await ruleOut(page, names.length - 1, keep);
  await expect(page.getByText('One card left. End your turn')).toBeVisible();
  await endTurn(page);
  await startTurn(page);
  await endTurn(page);
  await startTurn(page);
  await expect(page.getByText('Wrong, and you lose.')).toBeVisible();
  await page.getByRole('button', { name: 'Not yet' }).click();
  await guess(page, keep, { snap: () => expect(page.getByText('It’s your last card.')).toBeVisible() });
  await expect(page.getByRole('heading', { name: 'Player 2 wins!' })).toBeVisible();
  await expect(page.getByText('Out of cards! Player 1 had none left to guess.')).toBeVisible();
});

test('last one standing: a knockout asks which board to use', async ({ page }) => {
  await page.goto('/');
  const secrets = await deal(page, { players: 3 });
  await startTurn(page);
  await guess(page, secrets[1]);
  await expect(page.getByRole('heading', { name: 'Player 2 is out!' })).toBeVisible();
  await page.getByRole('button', { name: /^Start fresh/ }).click();
  await expect(page.locator('.faceoff')).toContainText('You’re questioning Player 1');
});

test('leaving asks first, stops the clock and can be called off', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /^One phone/ }).click();
  await page.getByRole('button', { name: /^Time per turn/ }).click();
  await page.getByRole('radio', { name: '30 seconds' }).click();
  await page.getByRole('button', { name: /^Deal/ }).click();
  await page.clock.runFor(2000);
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: 'Show my secret' }).click();
    await page.clock.runFor(1000);
    await page.getByRole('button', { name: /^Hide it/ }).click();
    await page.clock.runFor(1000);
  }
  await startTurn(page);
  await page.clock.runFor(5000);
  await page.getByRole('button', { name: /^Home/ }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.clock.runFor(60000);
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await page.clock.runFor(200);
  await expect(page.locator('.clock b')).toHaveText(/^2[45]$/);
  // A refresh hides the board, and the clock carries on instead of starting over.
  await page.reload();
  await page.clock.runFor(5000);
  await startTurn(page);
  await page.clock.runFor(200);
  await expect(page.locator('.clock b')).toHaveText(/^2[45]$/);
  await page.clock.runFor(26000);
  await expect(page.getByText('Time’s up! Player 1 ruled nothing out.')).toBeVisible();
  await page.getByRole('button', { name: /^Home/ }).click();
  await page.getByRole('button', { name: 'Leave and go home' }).click();
  await expect(page.getByRole('heading', { name: 'Guesswork' })).toBeVisible();
});

test('a secret never shows to the wrong player', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^One phone/ }).click();
  await page.getByRole('button', { name: /^Deal/ }).click();
  const show = page.getByRole('button', { name: 'Show my secret' });
  const hide = page.getByRole('button', { name: /^Hide it/ });
  await show.click();
  await expect(page.locator('.secret')).toHaveAttribute('aria-label', /^Your secret is/);

  // A refresh comes back hidden.
  await page.reload();
  await expect(show).toBeVisible();
  await expect(page.getByText('Your secret', { exact: true })).toHaveCount(0);

  // A double tap on "Hide it and pass" must not open the next player's card.
  await show.click();
  await expect(hide).toBeEnabled();
  await hide.dblclick();
  await expect(page.getByText('Secret 2 of 2')).toBeVisible();
  await expect(show).toBeVisible();
  await show.click();
  await hide.click();
  await expect(page.getByRole('button', { name: /peek/ })).toHaveCount(0); // not while the phone changes hands
  await startTurn(page);

  // Peeking: hidden, shown while held, hidden on release, and never in the button's spoken name.
  const { secrets } = await stored(page).then((x) => x.state ?? x);
  const word = new RegExp(secrets[1].split('-').pop(), 'i');
  const peek = page.getByRole('button', { name: /hold to peek at your secret/ });
  await expect(peek).not.toContainText(word);
  const box = await peek.boundingBox();
  await page.mouse.move(box.x + 50, box.y + 20);
  await page.mouse.down();
  await expect(peek).toContainText(word);
  expect(await peek.getAttribute('aria-label')).not.toMatch(word);
  await page.mouse.up();
  await expect(peek).not.toContainText(word);
});

test('picking a category: filters, search, nothing found', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^See all/ }).click();
  await page.getByRole('button', { name: 'Food', exact: true }).click();
  const cats = page.getByRole('group', { name: 'Categories', exact: true }).getByRole('button');
  await expect(cats).toHaveCount(6);
  const search = page.getByRole('textbox');
  await search.fill('robots');
  await expect(page.getByRole('heading', { name: 'No robots here yet' })).toBeVisible();
  await search.fill('poodle');
  await expect(page.getByText('1 category has a match')).toBeVisible();
  await search.fill('sea');
  await page.getByRole('button', { name: /^Sea Creatures/ }).click();
  const inside = page.getByRole('dialog', { name: 'Sea Creatures' });
  await expect(inside.getByRole('listitem')).toHaveCount(21);
  await inside.getByRole('button', { name: 'Back' }).click();
  await expect(search).toHaveValue('sea'); // back to the results
  await page.getByRole('button', { name: 'Stop searching' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('.cats [aria-checked], .cats .tick')).toHaveCount(0);
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(21);
  await page.keyboard.press('Escape');

  // Looking picked nothing. Playing one does, and Back returns to its place in the list.
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'One phone, play Dog Breeds' })).toBeVisible();
  await page.getByRole('button', { name: /^See all/ }).click();
  await cats.last().click();
  await page.getByRole('dialog').getByRole('button', { name: 'One phone, play World Landmarks' }).click();
  await expect(page.getByRole('radio', { name: '2 players' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(cats.last()).toBeInViewport();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'One phone, play World Landmarks' })).toBeVisible();
});

test('home: the card in the middle of the deck is the one Play names', async ({ page }) => {
  await page.goto('/');
  const deck = page.getByRole('radiogroup', { name: 'Category' });
  const inMiddle = () =>
    deck.evaluate((d) => {
      const mid = d.getBoundingClientRect().x + d.clientWidth / 2;
      return [...d.children].find((c) => Math.abs(c.getBoundingClientRect().x + c.offsetWidth / 2 - mid) < 4)?.getAttribute('aria-label');
    });
  const agrees = async () => {
    await expect(async () => {
      const name = await inMiddle();
      expect(name).toBeTruthy();
      await expect(page.getByRole('button', { name: `One phone, play ${name}`, exact: true })).toBeVisible({ timeout: 100 });
      await expect(deck.getByRole('radio', { name, exact: true })).toBeChecked({ timeout: 100 });
    }).toPass();
    return inMiddle();
  };
  await expect(deck.getByRole('radio')).toHaveCount(40);
  expect(await agrees()).toBe('Dog Breeds');
  await expect(deck.getByRole('radio', { checked: true })).toHaveAttribute('data-d', /^-?0\.000$/); // at rest: no tint, name solid
  await deck.evaluate((d) => d.scrollBy({ left: 470, behavior: 'smooth' })); // what a swipe does
  await expect(page.getByRole('button', { name: 'One phone, play Dog Breeds' })).toHaveCount(0);
  await page.waitForTimeout(600);
  const swiped = await agrees();
  expect(swiped).not.toBe('Dog Breeds');
  for (let i = 0; i < 4; i += 1) {
    await page.getByRole('button', { name: 'Surprise me' }).click();
    await page.waitForTimeout(900);
    await agrees();
  }
  const before = await agrees();
  const atEnd = await deck.getByRole('radio').last().isChecked(); // shuffle can land on the last card
  await deck.getByRole('radio', { checked: true }).press(atEnd ? 'ArrowLeft' : 'ArrowRight');
  await expect.poll(inMiddle).not.toBe(before);
  const now = await agrees();
  await page.reload();
  expect(await agrees()).toBe(now);
  // Tapping the middle card shows what's inside, and never starts a game.
  await deck.getByRole('radio', { checked: true }).click();
  const inside = page.getByRole('dialog', { name: now });
  await expect(inside.getByRole('listitem')).toHaveCount(21);
  await page.keyboard.press('Escape');
  await expect(inside).toHaveCount(0);
  expect(await agrees()).toBe(now);
  await deck.getByRole('radio', { checked: true }).click();
  await inside.getByRole('button', { name: /^One phone/ }).click();
  await expect(page.getByRole('radio', { name: '2 players' })).toBeVisible();
});

test('home: every card is the same width and holds its name, on the narrowest phone too', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const cards = await page.getByRole('radiogroup', { name: 'Category' }).evaluate((d) =>
    [...d.children].map((c) => {
      const words = document.createRange();
      words.selectNodeContents(c.querySelector('b'));
      return { name: c.ariaLabel, width: c.offsetWidth, fits: words.getBoundingClientRect().width <= c.firstChild.getBoundingClientRect().width - 12 };
    }),
  );
  expect(Math.max(...cards.map((c) => c.width)) - Math.min(...cards.map((c) => c.width))).toBeLessThanOrEqual(1);
  expect(cards.filter((c) => !c.fits)).toEqual([]);
});

test('home offers a rematch of the last game, whatever is picked now', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Rematch/ })).toHaveCount(0);
  await page.locator('.foot').getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('heading', { name: 'How to play', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await playRound(page);
  await expect(page.getByRole('list', { name: 'Wins so far' }).getByRole('listitem').first()).toContainText('Player 1, 1 win');
  await page.getByRole('button', { name: 'Home' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await expect(page.locator('.foot').getByRole('button', { name: 'How to play' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Rematch at Dog Breeds' }).click();
  await expect(page.getByRole('button', { name: 'Show my secret' })).toBeVisible();
  expect((await stored(page).then((x) => x.state ?? x)).categoryId).toBe('dogs');
});

test('main buttons stay on screen and nothing scrolls sideways', async ({ page }) => {
  await page.goto('/');
  const check = async (where) => {
    const bad = await page.evaluate(() => ({
      boardScrolls: [...document.querySelectorAll('.board')].some((b) => b.scrollHeight > b.clientHeight),
      off: [...document.querySelectorAll('.foot button')].filter((b) => b.getBoundingClientRect().bottom > window.innerHeight).length,
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('button')].filter((b) => b.offsetHeight < (b.matches('.card') ? 36 : 44) || b.offsetWidth < 44).map((b) => b.innerText),
    }));
    expect(bad, where).toEqual({ boardScrolls: false, off: 0, sideways: 0, small: [] });
  };
  await playRound(page, { snap: check });
  await check('winner');
});

test('rules, about, privacy and feedback slide between each other without reloading', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { window.sameVisit = true; });
  await page.getByRole('button', { name: 'How to play' }).first().click();
  for (const [tab, title] of [['Feedback', 'Feedback'], ['About', 'About'], ['Privacy', 'Privacy'], ['Rules', 'How to play']]) {
    await page.getByRole('link', { name: tab, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: title, exact: true })).toBeInViewport({ ratio: 0.9 });
    await expect(page).toHaveURL(new RegExp(`/${tab.toLowerCase()}$`));
  }

  // A swipe moves the strip; the page it rests on becomes the current tab.
  await page.locator('.strip').evaluate((el) => el.scrollTo({ left: el.clientWidth, behavior: 'smooth' }));
  await expect(page.getByRole('link', { name: 'About', exact: true })).toHaveAttribute('aria-current', 'page');

  // One step back, from the phone or the button, returns to the game.
  await page.goBack();
  await expect(page.locator('.info')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Guesswork' })).toBeVisible();
  await page.getByRole('button', { name: 'How to play' }).first().click();
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => window.sameVisit)).toBe(true);
});

test('dragging down on Home moves the lineup card a little, and it springs back', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.home.hello')).toBeVisible();
  const top = () => page.locator('.home .sheet').evaluate((el) => el.getBoundingClientRect().top);
  const rest = await top();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 180, y }] : [] });
  await touch('touchStart', 200);
  for (const y of [215, 240, 280]) await touch('touchMove', y);
  await expect.poll(top).toBeGreaterThan(rest + 5);
  expect(await top()).toBeLessThan(rest + 35);
  await touch('touchEnd');
  await expect.poll(top).toBeCloseTo(rest, 0);
});

test('each kind of link has its own words and picture, at a full address', async ({ request }) => {
  const seen = new Set();
  for (const path of ['/', '/join?room=ABCDE', '/friend?friend=bcdfghjkmn', '/category?gift=bcdfghjkmn']) {
    const html = await (await request.get(path)).text();
    const of = (name) => html.match(new RegExp(`<meta property="og:${name}" content="([^"]+)"`))?.[1];
    expect(of('image')).toMatch(/^https:\/\/[^/]+\/share\/\w+\.png$/);
    expect(of('title')).toBeTruthy();
    const res = await request.get(new URL(of('image')).pathname);
    expect(res.headers()['content-type']).toBe('image/png');
    expect((await res.body()).length).toBeLessThan(300_000); // WhatsApp skips bigger ones
    seen.add(of('image')).add(of('title'));
  }
  expect(seen.size).toBe(8);
});

test('a link straight to a page works, and Back leads to the game', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page.getByRole('region', { name: 'Privacy', exact: true })).toBeInViewport({ ratio: 0.9 });
  await page.getByRole('button', { name: 'Back to the game' }).click();
  await expect(page.getByRole('button', { name: /^One phone/ })).toBeVisible();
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
