# Guesswork

Guessing game for 2–4 people, on one phone or with a phone each. React + Vite on Vercel; online rooms run on Supabase (project `guesswork`).
What the game does today: `docs/CURRENT_GAME.md`.

## Rules

- Work on a branch. Never push to or merge into `main` unless the owner says to ship: it is the live game.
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
npm run lint              # names that don't exist, unused code, hooks used wrongly
npm run compare <old dist> <new dist>  # proves a refactor changed no screen: same markup, same pixels
npm run build:lab         # game + asset lab, into dist-lab/
npm test                  # game rules and sound mapping (Node's test runner, src/**/*.test.js)
npm run test:unit         # Vitest, tests/unit
npm run test:e2e          # Playwright at 390x844 and 360x640, tests/e2e
npm run playtest          # plays a round, screenshots to playtest-shots/, lists problems
npm run check:categories  # validates every category
npm run share-cards       # redraws the pictures shown with shared links, and the home screen icons
npm run lab:icons         # rebuilds the lab's icon subset
```

Before every push: `npm run build`, `npm run test:all`.

## Layout

```
src/game/engine.js        every rule, as a pure reducer. No React, no randomness.
src/data/categories.js    all category content; categoryIcons.js holds one Phosphor icon per category
src/data/questions.js     the example question in the help on a first turn, one per category
src/data/own.js           rules for categories players make; src/lib/yours.js keeps them on the phone; keep.js merges two phones' copies
src/components/           one component per screen, plus shared buttons
src/online/               playing in a room. Online.jsx picks the screen: Door, Lobby, Playing, Finished. room.js: what to say about a room. useRoom.js: this phone's seat. api.js: the room server
src/lib/account.js        the optional account: Google sign-in (google.js), syncing, links. Screens: components/Account.jsx, Gift.jsx
src/lib/friends.js        friends and what they sent. Screens: components/Friends.jsx, Invite.jsx
server/people.js          the account server's logic, with links and reports; friends.js is its friends part, pool.js the community and check.js the check before something goes public. server/limits.js stops floods
src/lib/community.js      the community on this phone. Screens: components/Community.jsx, Share.jsx, Checks.jsx (the owner's)
server/rooms.js           the room server's logic; the only code that sees both secrets. server/dev.js runs both locally
supabase/                 the database tables and the deployed functions around server/rooms.js and people.js. See docs/ONLINE.md
src/lib/                  sound, haptics, sharing, analytics, category search. server.js: every request to our servers. storage.js: everything saved on the phone. store.js: values several screens share
src/lib/features.js       what is switched off. Use its constants as `FRIENDS && ...` around whole screens, so the build leaves them out
src/styles/app.css        all styles
src/assets/               the game's Critters, sun rays and recorded sounds
public/                   licenses, share pictures, icon. About and privacy are in src/components/Info.jsx
share-previews.js         the words and picture chat apps show for each kind of link; src/lib/site.js makes the links
asset-lab.html, asset-lab/  the asset library page. Dev and Vercel previews only.
looks/                    experiments with other looks, drawn as pictures by looks/draw.mjs. hunzle/, mumzle/ and hunkahunch/ are playable prototypes; the last two share looks/play.js. simple/ holds pictures of the live game with less on each screen, homes/ sixteen tappable ideas for Home, picks/ eight versions of the two liked best. Not part of the game or the lab
tests/e2e/play.js         plays the game by its buttons. Update it when button labels change.
offline-worker.js         keeps a copy of the game on the phone, for playing without signal. offline.js puts it in the build as sw.js, src/lib/offline.js starts it. A new page address must be added to its PAGES. It stays on players' phones: to switch it off, ship an sw.js that deletes its copies and unregisters, don't just remove it
trim-icons.js             leaves unused icon weights out of the build. A new `weight=` has to be listed there; a test checks
vercel.json               addresses, caching and security headers. A new outside address must be added to its Content-Security-Policy
scripts/                  playtest, comparing builds, category checks, lab icons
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
