# Playing in a room

Two phones, one Duel. Supabase project `guesswork` (free plan, US East). No accounts.

- **Every move goes through one function**, `rooms`. `server/rooms.js` is the logic, using the game's own rules in `src/game/engine.js`. A phone gets only its own view (`viewFor`): never the other secret, the other board or anyone's token.
- **The table `rooms`** has one row per open room. Row level security is on with no policies, so only the function can reach it.
- **"Something changed"** is sent on a realtime channel named after the room's random id, with no content. The phone then asks for its view. If that channel fails, phones ask every 4 seconds.
- **A seat** is a random token kept in the phone's `localStorage`, so a refresh or the same link comes back to it.
- **A category somebody made** is sent with `create` or `category` as `own`, checked by `cleanOwn` in `src/data/own.js`, and kept in the room. Phones get it with their view and `lend` it to `getCategory`.
- **Rooms are deleted** when everyone leaves, or after a day without a move (hourly job in the database). The privacy page promises this.

## Local and tests

`npm run dev` and the Playwright tests use `server/dev.js`, the same logic with rooms in memory. They never touch Supabase.

## Deploying the room server

It does not deploy with Vercel. `supabase/functions/rooms/index.ts` imports the logic from GitHub at a fixed commit. After changing `server/rooms.js`, `engine.js`, `categories.js` or `own.js`: push, put the new commit in `index.ts`, and deploy the function (JWT check off: seats prove themselves with the room's token). Then `npm run build && node scripts/online-check.mjs` plays a game against the real server. **New or renamed categories need this too**, or online games of them fail.

**Test versions have their own function**, `rooms-preview`: same code, same table. Vercel previews are built to use it (`vite.config.js`), so a branch can change the server without touching live games. Deploy a branch's `index.ts` there first. When shipping, deploy it as `rooms` *before* merging: new servers understand old phones, not the other way around. To check the preview server: `VITE_ROOMS=rooms-preview npm run build && node scripts/online-check.mjs`.

## Know before selling

The free plan pauses a project after about a week with little use. Rooms then stop working until it is resumed in the Supabase dashboard; the one-phone game is not affected.
