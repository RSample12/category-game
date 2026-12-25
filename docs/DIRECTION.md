# Look and feel, chosen by the owner

Picked in the asset lab on 25 December 2026. Nothing here is in the game yet. Designs are made in Subframe first: project **Guesswork**, https://app.subframe.com/cad017861dbd, canvases "Look and color" and "Late night: picking a category".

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

## Picking a category: proposed, waiting for the owner

Subframe canvas "Late night: picking a category". It replaces the drop-down groups, which get long, uneven and hard to search as categories are added.

- Home shows only the chosen category, "See all", "Surprise me" and up to three played lately. Before any game is played, the "Played lately" row is hidden.
- "See all" opens one A to Z list. Themes are filters, not folders, so uneven themes leave no gaps and a category can be in more than one (Farm Animals: Animals and Nature).
- Keep to eight filters including All, so they always fit in two rows. A new theme needs at least four categories.
- Search checks category names and the cards inside. Name matches come first. Results say which card matched. Secrets are never involved: only the public card lists are searched.
- How to play, full rules, share, About, Privacy and Feedback move behind the book button on Home.
- The 43 categories drawn are a test of size. 23 of them are made-up examples, not a list to build.
- Needs in code later: a list of themes on each category instead of one group, and remembering the last few categories played on this phone.

## Suggested, waiting for the owner

- Card names on the small grid in Figtree, not Rammetto One, which is very wide.
- The timer ring goes around the player's Critter, and all 20 cards fit on a 390x844 screen without scrolling.

## Limits

- A Critter stands for a player. It must never hint at that player's secret card.
- Every motion needs a calm version for people who turn on reduced motion.
