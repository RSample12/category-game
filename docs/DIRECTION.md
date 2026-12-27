# Look and feel, chosen by the owner

Picked in the asset lab on 25 December 2026. **Built on `redesign-v2`, 25 December 2026.** Not in the live game yet. Designs are made in Subframe first: project **Guesswork**, https://app.subframe.com/cad017861dbd, canvases "Late night: picking a category" (screens 1 to 5) and "Late night: playing a round" (screens 6 to 18). The other two canvases are earlier tries.

## Picked

| Part | Choice | Used for |
| --- | --- | --- |
| Display font | Rammetto One | Title, headings, big moments |
| Body font | Figtree | Everything else |
| Icons | Phosphor, duotone | Buttons and categories |
| Characters | Critters | Players |
| Texture | Sun rays, purple | Backgrounds |
| Colors | **Late night** | Everything |
| Motion | Deal | Starting a round |
| Motion | Card flip | Showing a secret |
| Motion | Stamp | Ruling a card out |
| Motion | Wrong guess | Head-shake on a miss |
| Motion | Confetti | A win |
| Motion | Timer ring | The turn clock |

| Sound | File | Replaces in `src/lib/sound.js` |
| --- | --- | --- |
| Fan out | `fan.mp3` | `shuffle` |
| Card placed | `place.mp3` | `flip` |
| Soft thump | `stamp-soft.mp3` | `stamp` |
| Time's up | `bong.mp3` | `timeup` |

## Sounds for now

The owner agreed to these on 25 December 2026 and may change them later.

| Moment | Use |
| --- | --- |
| Right guess and win | Steel drum, `jingle-steel.mp3` |
| Wrong guess | Buzz, `wrong.mp3` |
| Undo, "Are you sure?", last-five-seconds tick, panels, everything else | Today's sound in `src/lib/sound.js` |

Listen to old and new together: today's are soft and made in code, the new ones are recordings.

## Late night colors

Night `#2A1866`, purple `#432B9C`, button purple `#5A3FBF`, shadow `#1A0D45`, mint `#63E6C4` (edge `#2B9C80`), coral `#FF7F8E` (edge `#C24459`), white cards, muted text on white `#5B4D85`. Mint means "on" or "browse". Coral means "chosen" or "play".

Chosen on 25 December 2026 over Sunny and five other looks (Ransom note, Police line-up, Bear supper club, Toy blocks, Four corners). Those stay in Subframe for reference only.

## Picking a category: approved 25 December 2026

Subframe canvas "Late night: picking a category". It replaces the drop-down groups, which get long, uneven and hard to search as categories are added.

- Home shows a deck of categories to swipe, Play, and a rematch link (see the later changes below).
- "See all" opens one A to Z list. Themes are filters, not folders, so uneven themes leave no gaps and a category can be in more than one (Farm Animals: Animals and Nature).
- Keep to eight filters including All, so they always fit in two rows. A new theme needs at least four categories.
- Search checks category names and the cards inside. Name matches come first. Results say which card matched. Secrets are never involved: only the public card lists are searched.
- How to play, full rules, share, About, Privacy and Feedback move behind the book button on Home.
- The 43 categories drawn are a test of size. 23 of them are made-up examples, not a list to build.
- In code: `themes` and `ALSO_IN` in `src/data/categories.js`, search in `src/lib/findCategories.js`.

## Playing a round: approved 25 December 2026

Subframe canvas "Late night: playing a round". Rules are unchanged. What is new in how it works:

- Players, "Are you sure", "Bo is out" and "Leave this game?" are full screens, not panels.
- Each seat keeps one Critter all game: 1 orange, 2 mint, 3 pink, 4 coral.
- "Hand it over" and "Your secret" share one layout, so nothing moves between taps.
- The tip row above the board always keeps the same height, so cards never shift under a finger.
- The person being questioned peeks with a button in their own Critter's color.
- Card names are in Figtree. Rammetto One is too wide for the small grid.
- The Home button on the winner screen goes straight home, with no question, because the game is over.
- "Leave this game?" no longer mentions scores, which are never shown.

States that are in the game but not drawn in Subframe:

| State | What it shows |
| --- | --- |
| Holding a peek | The same button, wider: "Bo's secret: Poodle". Hidden again on release |
| Last card left | "Does Bo have it?" screen with "It's your last card. Wrong, and you're out." (with 2 players: "you lose") Buttons: "Not yet" and "Guess" |
| Duel, or a guess that would win | "Right, and you win. Wrong, and your turn ends." |
| Wrong guess | Head-shake, then Pass the phone with "Ann guessed Poodle. Wrong." |
| Time's up | Pass the phone with "Time's up! Ann ruled out 2 cards." |
| Last ten seconds | Ring and number turn coral, and the number grows |
| No timer | The Critter without a ring |
| Winning because others ran out | "Out of cards" in place of the guess line |
| 2 or 3 players | Fewer names; with 2, "Who questions who" and "How it ends" are hidden |
| Names up to 14 letters | Shrink to fit, never cut off |
| Sound off | Crossed-out speaker |

Short screens: a phone browser's own bars leave about 660px of an 844px phone. There the board shrinks to fit, the turn bar and End turn stay put, and the secret card shrinks so its button is always in view. Checked at 390x664 and 360x640.

## Changes the owner asked for after playing, 25 December 2026

These are in code and not in Subframe, so where they differ the code is right.

- No "Hold to peek" on the "Pass to" screen. Peeking is only on the board.
- 21 cards in each category, so the board is seven full rows. They all fit without scrolling, down to 375x553. Rows share the height; on short screens the clock is smaller and the stamp sits in the card's corner.
- Rules, About, Privacy and Feedback are four tabs along the bottom of one screen. Tap or swipe and the pages slide; Back closes them in one go. They live in `src/components/Info.jsx` and keep their own addresses (`/about`, `/privacy`, `/feedback`, `/rules`).
- The title on Home is on one line.
- "Pass to" fills its spare height with a face-off: who you are questioning, both Critters and a "?" bubble. It gets flatter on short screens.
- Both buttons on "Leave this game?" are the same size and font, with an icon each.
- Nothing is drawn until both fonts have loaded (a second at most), so text never changes shape.
- Each kind of link has its own picture for chat apps, in `public/share/`, drawn by `npm run share-cards`. The words with them are in `share-previews.js`. Keep what matters in the middle square: some apps crop to it.
- The title is nine tilted cards, one letter each. On load (under a second) the Critters pop up with a soft bounce and the "o" turns over from a "?". Nothing else moves: the owner found cards dealing in and flipping too much. A slow load shows three hopping cards first.
- Setting up is one page ("Set up"): players, names, mode, clock. The owner's pick (A) from 10 mockups, for the fewest taps. The clock is one row that opens, so the modes fit. Big buttons use Figtree, not the title font (the owner's call). "One lie" was built and dropped by the owner.
- Home is a deck to swipe (branch `swipe-deck`, `src/components/Deck.jsx`): the card in the middle is always the chosen category and the one Play starts. Its size, colour and picture follow the finger. "See all" is a labelled button by the heading, because the owner wants the full category screen as a clear second choice (an icon alone was too easy to miss). Rematch, Play and shuffle are one row on the dark bar; rematch is an icon and only there after a game. The cards stand upright, white with a coloured picture in the middle and plain colour at the sides (the owner's pick from 24 mockups). The owner chose this over the category card, "See all", "Surprise me" and the face-off rematch card, which had five buttons for one decision.
- Everyone's wins are on the winner screen.
- Home has two ways to play: One phone (coral) and Online (mint), with one outlined button below: How to play until a game has been finished, then Rematch (the owner's pick, B). Online asks first: Host a room or Join a room, side by side in a sheet, the way other party games do it (the owner's idea). Shuffle sits beside See all. The owner chose this over a start screen with three buttons, to keep the deck first. Tapping a category opens its cards instead of starting a game (the owner's request), with the same two buttons under them.
- Home moves: drag down and the lineup card gives a little (`src/lib/usePull.js`). It does not happen with reduced motion.
- 40 categories, with two new themes: Movies and Fun. Everyday ones (tools, clothes, jobs and so on) were swapped for pop culture. That makes eight filters, the most that fit.

## Limits

- A Critter stands for a player. It must never hint at that player's secret card.
- Every motion needs a calm version for people who turn on reduced motion.
