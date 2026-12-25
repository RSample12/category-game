# Guesswork

Pass-and-play guessing game for 2–4 people on one phone. React + Vite, no backend, hosted on Vercel.
What the game does today: `docs/CURRENT_GAME.md`. The README is out of date; trust that file instead.

## Rules

- Work on `redesign-v2`. Never push to or merge into `main`: it is the live game.
- `backup-before-redesign-v2` is the untouched copy of the game before the redesign. Never push to it.
- Keep React + Vite. No game engine.
- The owner reads on a phone: keep summaries short and in plain words.
- Ask before adding a paid service, an account or a third-party skill or plugin. Read a skill's files before adding it.
- The game will be sold. No asset goes in without a row in `docs/ASSETS.md`. Reject non-commercial or unclear licenses.
- A secret must never be visible, spoken or announced to the wrong player, including after a refresh.
- Only the main session writes app code. Subagents advise, write docs or test. `.claude/settings.json` enforces this for file edits.
- Subagents and skills load when a session starts on this branch. After changing one, start a new session.

## Commands

```bash
npm install
npm run dev               # game at :5173, asset lab at :5173/asset-lab
npm run build             # exactly what production gets (no asset lab)
npm run build:lab         # game + asset lab, into dist-lab/
npm test                  # game rules and sound mapping (Node's test runner, src/**/*.test.js)
npm run test:unit         # Vitest, tests/unit
npm run test:e2e          # Playwright at 390x844 and 360x640, tests/e2e
npm run playtest          # plays a round, screenshots to playtest-shots/, lists problems
npm run check:categories  # validates every category
npm run share-card        # redraws the picture shown with shared links
npm run lab:icons         # rebuilds the lab's icon subset
```

Before every push: `npm run build`, `npm run test:all`.

## Layout

```
src/game/engine.js        every rule, as a pure reducer. No React, no randomness.
src/data/categories.js    all category content; categoryIcons.js holds one Phosphor icon per category
src/components/           one component per screen, plus shared buttons
src/lib/                  sound, haptics, sharing, analytics, category search, pick of the day
src/styles/app.css        all styles
src/assets/               the game's Critters, sun rays and recorded sounds
public/                   licenses, share image, icon. About and privacy are in src/components/Info.jsx
asset-lab.html, asset-lab/  the asset library page. Dev and Vercel previews only.
tests/e2e/play.js         plays the game by its buttons. Update it when button labels change.
scripts/                  playtest, category checks, lab icons
docs/                     CURRENT_GAME, ASSETS, CUSTOM_ART, TOOLS
```

The asset lab must never reach production. `vite.config.js` adds it only when `VERCEL_ENV=preview` or `ASSET_LAB=1`.
Code in `src/` must not import from `asset-lab/`. To use an asset in the game, follow the `add-asset` skill.

## Which tool for what

One design tool per task. Do not mix them on the same screen.

| Task | Use |
| --- | --- |
| Design a screen or flow | Subframe. Approved designs live there and are the source of truth |
| Choose fonts, icons, characters, sound | `/asset-lab` and `docs/ASSETS.md` |
| Polish visuals that are already in code | frontend-design skill |
| Rules, scoring, balance | game-designer agent |
| Flows, secrecy, passing the phone, reach, accessibility | ux-ui agent |
| Look, motion, sound, licenses | art-director agent |
| Find bugs | qa agent with the playtest skill |
| Deploys and logs | Vercel connector (project `category-game`) |
| Add an asset or a category | add-asset, add-category skills |

The look and sounds the owner picked: `docs/DIRECTION.md`. Follow it.
What is connected and what is missing: `docs/TOOLS.md`.
