/**
 * Plays the game through its real buttons, the way people at a table would.
 * Shared by the Playwright test and scripts/playtest.mjs, so a redesign only has to update this file.
 * `snap(name)` is called on every screen worth a screenshot.
 */
const button = (page, name) => page.getByRole('button', { name });
const card = (page, name) => page.locator('.board').getByRole('button', { name, exact: true });

/** Setup to first handoff. Returns everyone's secret, read off their own reveal screen. */
export async function deal(page, { players = 2, mode, snap = async () => {} } = {}) {
  await snap('home');
  await button(page, /^One phone/).click();
  await page.getByRole('radio', { name: `${players} players` }).click();
  if (mode) await page.getByRole('radio', { name: new RegExp(`^${mode}`) }).click();
  await snap('players');
  await button(page, /^Deal \d cards/).click();
  const secrets = [];
  for (let p = 0; p < players; p += 1) {
    await button(page, 'Show my secret').waitFor();
    if (p === 0) await snap('reveal-hidden');
    await button(page, 'Show my secret').click();
    const label = await page.getByRole('img', { name: /^Your secret is / }).getAttribute('aria-label');
    secrets.push(label.replace('Your secret is ', ''));
    if (p === 0) await snap('reveal-shown');
    await button(page, /^Hide it/).click();
  }
  return secrets;
}

export async function startTurn(page) {
  await button(page, /start my turn/).click();
  await page.locator('.turn').waitFor();
  const gotIt = button(page, 'Got it'); // the help, on a phone that has never played
  if (await gotIt.count()) await gotIt.click();
}

/** Rule out the first `count` cards that are still open, never the `keep` one. */
export async function ruleOut(page, count, keep) {
  const open = await page.locator('.board button:not([disabled]) .nm').allTextContents();
  for (const name of open.filter((n) => n !== keep).slice(0, count)) await card(page, name).click();
}

export async function endTurn(page) {
  await button(page, /end turn/i).click();
}

export async function guess(page, name, { snap = async () => {} } = {}) {
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await card(page, name).click();
  await snap('guess-prompt');
  await page.getByRole('dialog').getByRole('button', { name: /guess/i }).click();
}

/** One full two-player round: a rule-out turn, a wrong guess, then a right one. */
export async function playRound(page, { snap = async () => {} } = {}) {
  const [mine, theirs] = await deal(page, { snap });
  await snap('handoff');
  await startTurn(page);
  await snap('turn');
  await ruleOut(page, 3, theirs);
  await snap('turn-ruled-out');
  await endTurn(page);

  await startTurn(page);
  const wrong = (await page.locator('.board .nm').allTextContents()).find((n) => n !== mine);
  await guess(page, wrong, { snap });
  await page.getByText(/Wrong\./).waitFor();
  await snap('handoff-after-wrong');

  await startTurn(page);
  await guess(page, theirs);
  await page.getByRole('heading', { name: /Player 1.*wins/i }).waitFor();
  return { mine, theirs };
}
