# Playing in a room

2 to 4 phones, every mode the one-phone game has. Supabase project `guesswork` (free plan, US East). No account needed.

- **Every move goes through one function**, `rooms`. `server/rooms.js` is the logic, using the game's own rules in `src/game/engine.js`. A phone gets only its own view (`viewFor`): never another secret, another board or anyone's token. The exceptions are the rules' own: all against one shares one board, whoever knocks somebody out sees that board before choosing, and everything shows when a game is over (in all against one, only that round's secret).
- **The table `rooms`** has one row per open room. Row level security is on with no policies, so only the function can reach it.
- **"Something changed"** is sent on a realtime channel named after the room's random id, with no content. The phone then asks for its view. If that channel fails, phones ask every 4 seconds.
- **A seat** is a random token kept in the phone's `localStorage`, so a refresh or the same link comes back to it.
- **A category somebody made** is sent with `create` or `category` as `own`, checked by `cleanOwn` in `src/data/own.js`, and kept in the room. Phones get it with their view and `lend` it to `getCategory`.
- **The mode** is the host's to set (`setup`). Which list counts depends on how many are in the room: `duel` with 2, `rules` with 3 or 4. Both are remembered.
- **The clock** is the server's. `began` is when the turn started, and phones get `spent` and carry on counting. The first turn's clock starts when that player has put their secret away, or after 25 seconds. When a clock runs out the player's own phone says so; if it doesn't, any other phone can 3 seconds later (`time`).
- **Rounds** (best of 3, all against one) and rematches deal once everyone has tapped. Only a whole match counts as a win.
- **Leaving a game** with 3 or 4: whoever questioned them takes over their target with a fresh board (`LEAVE` in the engine), and they stay in `players` as `gone` until the room is back in the lobby. A duel, or all against one, stops instead. Nobody can join in the middle.
- **A phone that is away** can be taken out: by the host in the lobby, by anyone in a game of 3 or 4. The server can't check that it really is away.
- **Older phones** don't send `kit: 2`. Rooms they open stay a duel for 2, and newer rooms answer them `busy`.
- **Rooms are deleted** when everyone leaves, or after a day without a move (hourly job in the database). The privacy page promises this.

## Accounts and links

Optional. Google sign-in is Firebase Authentication (project `playguesswork`, free plan, Analytics off, owned by playguesswork@gmail.com). Everything else is ours, in Supabase.

- **The function `people`** runs `server/people.js`. The phone sends Firebase's ID token; the function checks Google's signature, issuer and audience, and uses only the account number in it.
- **The table `people`** has a row per account: name, monster, and what they keep. **`links`** maps a link's code to somebody's category. Both have row level security on with no policies. Never store an email or a Google name here: the privacy page promises it.
- **Two phones** agree through `src/data/keep.js`: every id has the time it last changed, and the latest wins. Nothing is merged into the phone during a game or in a room.
- **Google's popup** only opens straight from a tap, so `google.js` is loaded when the sheet opens, before the tap.
- **Sign-in only works on addresses listed in Firebase** (Authentication, Settings, Authorized domains): playguesswork.app (with and without www), the first address category-game-woad.vercel.app, which stays on, and a branch's preview address while testing. A new domain has to be added there.
- **Google's sign-in window says playguesswork.app** because `authDomain` in `src/lib/google.js` is ours and `vercel.json` passes `/__/auth/` on to Firebase. Google's OAuth client must list `https://playguesswork.app/__/auth/handler` as a redirect address, or nobody can sign in. A new domain needs all three changed.
- The dev server and tests use a stand-in for Google (`src/lib/googleDev.js`), which is never in a build.
- `people-preview` is to `people` what `rooms-preview` is to `rooms`, below. It uses the same tables, so test accounts are real accounts. Deploy again after changing `limits.js`, `people.js`, `pool.js`, `check.js`, `keep.js`, `own.js` or `categories.js`.

## Friends

`server/friends.js`, part of the `people` function. Tables: `invites` (one code each), `friends` (a row each way), `blocks`, `sends` (what hasn't been looked at; it points at the category's link, so newest cards and takedowns apply). A phone knows a friend only by `key`, never by account number. Nothing about friends is stored on the phone except which gifts were already announced.

## The community

Categories shared with everyone. `server/pool.js` has the rules, `server/check.js` the check, both part of the `people` function. Tables: `pool` (one row per shared category), `pool_saves`, `pool_reports`, `settings`.

- **Others only ever see `live`**, a copy from when it passed. Changes wait in `next` and have to pass too.
- **The check**: plain rules first (rude words, phone numbers, links, copies), then an AI model through Vercel's AI Gateway. Only a clear "fine" goes live by itself. "Not sure", no answer, no key or no money left all wait for the owner, under To check. It gets the category's name, cards and player name, nothing else: the privacy page promises it.
- **To switch the AI on**: the secret `AI_GATEWAY_API_KEY` in Supabase (Edge Functions, Secrets), from a Vercel AI Gateway key with a monthly limit; and which model, in the table `settings`, key `checker`. Without either, everything waits for the owner. **It's off for now** (Vercel's smallest top-up is $10): the key is saved, `checker` is empty. When it goes on, the app has to say so again first: that the category goes to an AI model by Anthropic through Vercel (Privacy), how long it takes (Rules), and that we weren't sure (`Share.jsx`). Those words were in commit 994dd2b.
- **Reports**: three hide it until the owner looks. Two taken down and somebody can't share anymore (`noshare` on the person), until the owner lets them back in.
- **Popular** needs three saves. Everything starts under New.
- The switch "Community sharing" on the owner's page stops new ones. It counts for test versions and the live game alike: they share the tables.
- One played without saving is kept on the phone as "borrowed" (`src/lib/yours.js`, the last three), so a refresh finds it.

## Counting games

Vercel's free plan only records page views, so the function `count` keeps a number per day (UTC), mode, group size, category, and room or one phone, in the table `counts`. `server/counts.js` decides what may be counted; phones send it from `trackGame` in `src/lib/analytics.js`. Nothing about who played is saved, not even a scrambled address: the privacy page promises it.

- `event` is `started`, `rematch` (also a new game) or `finished`. Only whole matches count, once each. In a room, one phone counts for everyone.
- `event` `crashed` is the crash screen (`src/components/Crash.jsx`): `mode` holds the screen it happened on, `players` is 0.
- `test` is true for anything not played on the real addresses: previews, `vite preview`, the check scripts. There is one function for all of them.
- A game played without signal isn't counted, not later either.
- To read it, in Supabase's SQL editor: `select mode, sum(n) from counts where not test and event = 'finished' group by 1 order by 2 desc`.
- Deploy again (new commit in `index.ts`) after changing `counts.js`, modes or categories. A category it doesn't know is counted as `other`.

## Limits and reports

- **`server/limits.js`** caps how often one connection may open or look for rooms, open links, sign in, sync and report. Counts are in the table `hits`, keyed by a scrambled address, and swept hourly. Moves in a game only meet a rough limit kept in memory. Over the limit, phones get `slow`. The dev server has no limits.
- **`reports`** holds one row per link and connection, with the category as it was. Three stop the link (`ENOUGH` in `people.js`). The owner is recognized by the address in Google's token (`OWNER` in `supabase/functions/people/index.ts`). Settling deletes the rows; taking down sets `links.down`.
- This doesn't stop an attack from thousands of connections. Supabase's free plan then hits its monthly cap and online play pauses; it can't run up a bill.

## Local and tests

`npm run dev` and the Playwright tests use `server/dev.js`, the same logic with rooms and accounts in memory. They never touch Supabase.

## Deploying the room server

It does not deploy with Vercel. `supabase/functions/rooms/index.ts` imports the logic from GitHub at a fixed commit. After changing `server/rooms.js`, `limits.js`, `engine.js`, `categories.js` or `own.js`: push, put the new commit in `index.ts`, and deploy the function (JWT check off: seats prove themselves with the room's token). Then `npm run build && node scripts/online-check.mjs` plays a game against the real server, and `online-check-3.mjs` one with three phones, a clock and a phone that goes away. **New or renamed categories need this too**, or online games of them fail.

**Test versions have their own function**, `rooms-preview`: same code, same table. Vercel previews are built to use it (`vite.config.js`), so a branch can change the server without touching live games. Deploy a branch's `index.ts` there first. When shipping, deploy it as `rooms` *before* merging: new servers understand old phones, not the other way around. To check the preview server: `VITE_ROOMS=rooms-preview npm run build && node scripts/online-check.mjs`.

**Packages in the functions are locked to exact versions**, so a deploy never brings in something new by itself. `npm audit` doesn't see them: check them by hand when changing one, and try it on the preview functions first.

## Know before selling

The free plan pauses a project after about a week with little use. Rooms then stop working until it is resumed in the Supabase dashboard; the one-phone game is not affected.
