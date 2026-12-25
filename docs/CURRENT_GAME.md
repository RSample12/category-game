# The game today

What Guesswork does as of `main` at `3cbe583`. Behavior only, not looks. Source of truth: `src/game/engine.js`.

## A game in short

1. Pick one of 20 categories. Each has 20 cards.
2. Choose 2, 3 or 4 players, optional names (14 characters), an ending rule (3–4 players) and a turn timer.
3. Everyone is dealt a different secret card from the same category and sees it privately, one at a time.
4. Players take turns with the phone. Questions and answers are spoken out loud; the app does not record them.
5. Guess your target's card before someone guesses yours.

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
| 2 | Duel | First right guess wins. If you run out of cards, the other player wins. |
| 3–4 | Last one standing (default) | A right guess knocks your target out and you take over their target. You choose to use their board or start fresh. If a player runs out of cards, their hunter gets their target with a fresh board. Last player in wins. |
| 3–4 | First to solve | First right guess wins outright. A player who runs out of cards is skipped but still answers questions. If one player is left, they win. |

**Timer:** off, 30, 60 or 90 seconds a turn. At zero the turn ends, rule-outs are kept, and an open guess is cancelled. It ticks for the last five seconds.

## Scoring

- The winner gets 1 point. Nothing else scores.
- Points belong to the seat (player 1, 2…), not the name. Removing a player clears that seat's points.
- Points are saved but never shown anywhere (see bugs).
- The end screen shows everyone's card, turns each, wrong guesses, and the fastest turn if the timer was on. With 3–4 players it also lists the knockouts.

## Secrets

- Two steps per player: a hidden "hand it over" step, then the card.
- You can hold a button to peek at your own card, before your turn or while you are being questioned.
- A refresh never lands on a visible secret. Mid-turn goes back to the handoff, mid-reveal goes back to hidden.

## Starting again

Rematch keeps the category, players and points, and deals new cards. Every game starts with player 1. The home screen remembers the last finished game.

## Category format

In `src/data/categories.js`, inside one of five groups (Characters, Animals, Food, People, Places):

```js
define('birds', 'Birds', 'Wings, beaks and feathers.', ['Bald Eagle', 'Hawk', /* 20 names */]),
```

- `id` is permanent: lowercase, unique. Saved games use it.
- Card ids are made from the category id and name (`birds-bald-eagle`), so names must differ by more than case, accents or punctuation.
- Exactly 20 names. Up to 22 characters each, no word over 13 letters.
- One icon in `src/data/categoryIcons.js`: 24×24 SVG path data.
- `npm run check:categories` checks all of this.

## Known bugs

Not fixed: this branch is setup only.

| # | Bug | How to see it |
| --- | --- | --- |
| 1 | **Refreshing lets you skip the wait before a final guess.** | Rule out all but one card, do not end the turn, refresh, start the turn. It offers the guess at once, so the other player loses their turn. |
| 2 | **The feedback address is a placeholder** (`feedback@example.com`), so feedback goes nowhere. | Home, Feedback. |
| 3 | The turn timer keeps running behind "Leave this game?" and can end your turn. | Timer 30, start a turn, tap Home, wait. |
| 4 | Refreshing mid-turn restarts the timer from full. | Timer on, start a turn, refresh, start again. |
| 5 | Points are counted but never shown, though the leave message promises "Scores from earlier rounds are kept". | Win two games and look for a score. |
| 6 | Refreshing on the winner screen counts the same game again in analytics. | By reading `App.jsx`; not observed live. |
| 7 | "Full table" is cut off at 360 px wide. | Player choices on a small phone. |
| 8 | The peek button on the turn screen and the name boxes are 40 px tall, under the 44 px target. | `npm run playtest`. |

Out-of-date text: the README has the old name, says two players and says the starter alternates. A comment in `engine.js` also says rematch moves the first turn on. It does not.

## To decide before charging money

- The About page and privacy text describe a free game.
- Categories use real brands and living people: Pokémon, cartoon and game characters, restaurants, actors, musicians, soccer players. Naming them in a free game and selling a game built on them are different risks. Get legal advice before launch, and never add their pictures or logos.
