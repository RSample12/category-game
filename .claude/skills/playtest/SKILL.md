---
name: playtest
description: Run Guesswork, play a full round in a real browser at two phone sizes, take screenshots of every screen and report problems. Use to check a change works, before a pull request, or when asked to play, test or screenshot the game.
---
# Playtest

1. `npm install` if `node_modules` is missing.
2. `npm run playtest`. It starts the game itself, plays a two-player round at 390x844 and 360x640, and saves pictures to `playtest-shots/`. For a deployed copy: `npm run playtest -- --url <address>`. Protected Vercel previews need a login, so test those locally.
3. Open **every** screenshot. The script finds errors, sideways scrolling and small buttons. Only you can see cut-off text, overlaps, wrong player names, bad contrast or a secret on the wrong screen.
4. If the change touches rules, timer, names or 3–4 players, play that case too. `tests/e2e/play.js` has `deal`, `startTurn`, `ruleOut`, `endTurn` and `guess` to build on; write the extra script in the temp folder.
5. If a step times out, look at the last screenshot. Either the game is stuck, or a button was renamed and `tests/e2e/play.js` needs the new name. Say which.

## Report

- One line: does a full round work at both sizes?
- Problems, worst first: phone size, steps, expected, actual, screenshot.
- Mark the ones already in `docs/CURRENT_GAME.md` as known.
- What you did not test.

Send the few screenshots that matter, not all of them. Do not fix anything while playtesting.
