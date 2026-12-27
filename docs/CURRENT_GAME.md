# The game today

What Guesswork does. Behavior only, not looks. Source of truth: `src/game/engine.js`.

## A game in short

1. Pick one of 40 categories. Each has 21 cards. Tapping a category, on Home or in See all, shows its cards and starts nothing. In See all it doesn't pick it either: going Back leaves Home as it was, and only One phone or Online picks it. Or make your own: see below.
2. Choose 2, 3 or 4 players, optional names (14 characters), a game mode and a turn timer, all on one page.
3. Everyone is dealt a different secret card from the same category and sees it privately, one at a time.
4. Players take turns with the phone. Questions and answers are spoken out loud; the app does not record them.
5. Guess your target's card before someone guesses yours.

Playing on one phone works **without signal**, once the game has been opened there with signal. With signal, a new version of the game always shows right away. Games played without signal aren't counted. How: `offline-worker.js`.

## Online

For 2 to 4 players with a phone each, with every mode and clock below. Pick a category, tap **Online**, then **Host a room** or **Join a room** (with a friend's code). Online under a category's cards hosts that one right away. A hosted room opens with a 4-letter code and a link to send. The host (first one in) picks the category, the mode and the clock, and deals. The modes on offer depend on how many are in the room. Questions are still asked out loud. Each phone shows its own secret, its own board, whose turn it is and their clock; you can peek at your own card on anyone else's turn. Players take turns to start. Rounds and rematches deal once everyone has tapped; "Change game" goes back to the room. If somebody leaves a game of 3 or 4 the others play on (all against one stops). If a phone goes away in one, anybody left can go on without it. How it works: `docs/ONLINE.md`.

## Your own categories

**Off for the first launch** (`docs/LAUNCH.md`): Community, Send to a friend, Friends and Reporting below, and the person button on Home. Signing in is only at the bottom of Yours.

- **See all** has two tabs. **Ours** is the A to Z list. **Yours** has "Make a category", the ones you made, and the ones you saved with the heart in a category's top corner.
- Making one: name (20 characters), color, picture, then cards. 12 to 21 cards, 22 characters each, no word over 13 letters, no doubles. A pasted list (lines or commas) adds many at once.
- Everything is kept as you type. With fewer than 12 cards it shows as "Not finished" and can't be played.
- Home's deck starts with the ones you made, then saved ones, both with a heart, then the rest A to Z.
- Kept in this phone's `localStorage` (`guesswork:yours`, see `src/lib/yours.js`). Without an account, clearing the site's data deletes them.
- **Signing in** is optional: one Google button, behind the person button at the top of Home, at the bottom of Yours, and when you send a category. Your categories are then on every phone you sign in on. The first time you pick a name and a monster for friends to see. Signing out empties the phone; deleting the account keeps the phone's copy.
- **Community** (See all, Community): what people shared with everyone, Popular or New, with its own search. Anyone can play, keep or report one. To share yours: open it, Share, Share with everyone (needs an account). It's checked first: fine goes live at once, a problem says which card, and unsure ones wait for the owner's page To check (Account). Yours shows Public, Checking or Needs a fix.
- **Send to a friend** (needs an account) is behind Share, under the play buttons of a category you made. The friend opens the link without signing in, looks inside, and can keep a copy under "From friends". They can't change it or send it on. The link shows your newest cards and stops when you delete the category. Copies already kept stay as they were.
- **Friends** (needs an account): your monster at the top of Home opens them. Opening somebody's invite link makes you both friends. Then a category goes over in one tap, from the friend or from the category. It waits under "New for you", with a dot on your monster and a note that drops in on Home once. There are no phone notifications. Removing or blocking is silent; opening an invite from somebody you blocked undoes it.
- **Reporting:** the page a link opens has a flag. Three different connections reporting it stop the link until it's checked. The owner (signed in as playguesswork@gmail.com) sees a dot on their monster and settles reports from the friends page, under Your account: take the link down, or leave it.
- Online, the room holds a copy of the cards until it closes. The friend can play it there; to keep it they need the link above. Categories can't be made or changed while in a room.
- Analytics only ever sees `own`, never a name or a card.

## Who questions whom

Each player hunts the next one in the list, and the last hunts the first. With two players you hunt each other.

## A turn

- Ask your target one yes/no question out loud, then **rule out** any number of cards **or guess** one. Never both.
- Cards ruled out this turn can be undone until the turn ends. Then they lock.
- Guessing is unavailable while this turn has unlocked rule-outs.
- You cannot rule out all your cards. Ruling out down to one ends your turn as normal. Your next turn opens by asking if you want to guess that last card; you can decline.
- Every guess asks for confirmation.
- **Right guess:** see endings below.
- **Wrong guess:** that card is ruled out and the turn ends. If it was your last card, you are out.
- The app cannot tell if you rule out the correct card by mistake.

## Modes

| Players | Ending | How it works |
| --- | --- | --- |
| 2 | Duel (default) | First right guess wins. If you run out of cards, the other player wins. |
| 2 | Best of 3 | First to win two rounds. Player 2 starts round 2. Only the match counts as a win. |
| 2 | Speed duel | One clock each for the whole game (2, 3 or 5 minutes), running only on your own turns. Run out and you lose. Replaces the turn timer. |
| 3–4 | Last one standing (default) | A right guess knocks your target out and you take over their target. You choose to use their board or start fresh. If a player runs out of cards, their hunter gets their target with a fresh board. Last player in wins. |
| 3–4 | First to solve | First right guess wins outright. A player who runs out of cards is skipped but still answers questions. If one player is left, they win. |
| 3–4 | All against one | A round for each player, who holds the only secret. The others share one board, with the phone in the middle: no passing between turns. A turn is ask, rule out, then guess if you want. Right: 1 point and the round ends. Wrong: you miss your next turn. If the askers run out of cards the holder scores. Most points wins, then fewest wrong guesses, then the win is shared. |

**Timer:** off, 30, 60 or 90 seconds a turn. At zero the turn ends, rule-outs are kept, and an open guess is cancelled. It ticks for the last five seconds.

## Scoring

- The winner gets 1 point. Nothing else scores.
- Points follow the name, worked out at each deal from the last finished game. A new name starts at 0. Unnamed players keep them by seat.
- The winner screen shows everyone's wins. "Set everyone's wins to 0" is at the bottom of "Who's playing?".
- The end screen shows everyone's card, turns each, wrong guesses, and the fastest turn if the timer was on. With 3–4 players it also lists the knockouts.

## Secrets

- Two steps per player: a hidden "hand it over" step, then the card.
- You can hold a button on the board to peek at your own card while you are being questioned. The "Pass to" screen never shows a secret.
- A refresh never lands on a visible secret. Mid-turn goes back to the handoff, and the clock carries on from the same second when the turn starts again, mid-reveal goes back to hidden.

## Starting again

Rematch keeps the category, players and points, and deals new cards. Every game starts with player 1. Home's Rematch button (under One phone and Online) brings back the last finished game's players, category and settings, whatever is picked now. Until a game has been finished, How to play is there instead. After only online games the spot is empty.

## Category format

In `src/data/categories.js`, inside its main theme (Characters, Animals, Food, People, Places, Movies, Fun). `ALSO_IN` adds it to more themes:

```js
define('birds', 'Birds', 'Wings, beaks and feathers.', ['Bald Eagle', 'Hawk', /* 21 names */]),
```

- `id` is permanent: lowercase, unique. Saved games use it.
- Card ids are made from the category id and name (`birds-bald-eagle`), so names must differ by more than case, accents or punctuation.
- Exactly 21 names. Up to 22 characters each, no word over 13 letters.
- One icon in `src/data/categoryIcons.js`: a Phosphor icon.
- `npm run check:categories` checks all of this.

## Known bugs

| # | Bug | How to see it |
| --- | --- | --- |
| 2 | Refreshing on the winner screen counts the same game again in analytics. | By reading `App.jsx`; not observed live. |

Fixed on this branch: refreshing to skip the wait before a final guess, the timer running behind "Leave this game?", the cut-off "Full table" label, and tap targets under 44 px. The live game still has all four.

Out-of-date text: the README has the old name, says two players and says the starter alternates.

## To decide before charging money

- The About page and privacy text describe a free game.
- On 25 December 2026 the owner chose to add categories built on films, brands and living people (Star Wars, Disney, Harry Potter, superheroes, NBA, candy, cars and more) and to replace any that turn out to be a legal problem later.
- Categories use real brands and living people: Pokémon, cartoon and game characters, restaurants, actors, musicians, soccer players. Naming them in a free game and selling a game built on them are different risks. Get legal advice before launch, and never add their pictures or logos.
