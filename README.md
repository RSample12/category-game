# Guesswork

A guessing game for 2 to 4 players: everyone gets a secret card, and you win by working out theirs first.
Play by passing one phone around, or online with a phone each. Live at [playguesswork.app](https://playguesswork.app).

React and Vite on Vercel. Online rooms and accounts run on Supabase functions; signing in with Google is optional.

## Run it

```bash
npm install
npm run dev         # http://localhost:5173, with rooms and accounts kept in memory
npm run lint        # mistakes, not style
npm run test:all    # lint, game rules, units, then the whole game in a browser at two phone sizes
npm run build       # exactly what players get, in dist/
```

## Where things are

| | |
| --- | --- |
| `src/game/engine.js` | Every rule of the game, with no React and no chance in it |
| `src/components/`, `src/online/` | The screens |
| `src/lib/` | Everything around the game: saving, sound, the account, talking to the servers |
| `src/data/` | The categories |
| `server/` | The logic of the room and account servers |
| `supabase/` | The database, and the functions that run `server/` |

More in `CLAUDE.md` (the full layout and the rules for working on it), `docs/CURRENT_GAME.md` (what the game does),
`docs/ONLINE.md` (servers), `docs/LAUNCH.md` (what is switched off for now) and `docs/ASSETS.md` (licenses).

## Security

- Nothing secret is in this repository or in what players download. Two keys are visible on purpose: Supabase's
  publishable key and Firebase's web key. They only say which project to ask.
- Every database table refuses those keys. Only the functions reach the data, with a key that stays on the server.
- A secret card is only ever sent to the phone it belongs to, until the game is over (`server/rooms.js`).
- `vercel.json` sends the security headers. A new outside address has to be added there, or browsers will block it.
