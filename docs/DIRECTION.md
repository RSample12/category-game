# Look and feel, chosen by the owner

Picked in the asset lab on 25 December 2026. Nothing here is in the game yet. Designs are made in Subframe first: project **Guesswork**, https://app.subframe.com/cad017861dbd, canvas "Look and color".

## Picked

| Part | Choice | Used for |
| --- | --- | --- |
| Display font | Rammetto One | Title, headings, big moments |
| Body font | Figtree | Everything else |
| Icons | Phosphor, duotone | Buttons and categories |
| Characters | Critters | Players |
| Texture | Sun rays | Backgrounds |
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

## Suggested, waiting for the owner

- Card names on the small grid in Figtree, not Rammetto One, which is very wide.
- Colors: **Sunny** (yellow and grape) or **Late night** (deep purple, coral and mint). Home and Turn are drawn in both.
- The timer ring goes around the player's Critter, and all 20 cards fit on a 390x844 screen without scrolling.

## Limits

- A Critter stands for a player. It must never hint at that player's secret card.
- Every motion needs a calm version for people who turn on reduced motion.
