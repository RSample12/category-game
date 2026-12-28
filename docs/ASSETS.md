# Asset log

Every font, picture, sound and animation in the game or the asset lab. The game will be sold, so everything here allows commercial use. If an asset has no row, it does not ship.

**Status:** *Live* is in the game today. That means in the redesign on `redesign-v2`; the old game on `main` still has the previous set. *Lab* is only on `/asset-lab`, waiting to be chosen.

**Credits owed when shipped:** "Required" means it must appear on a credits screen or in the license list shipped with the game. OFL fonts must also ship with their license file, and cannot be sold on their own. The license texts ship in `public/licenses.txt`, linked from About.

## Fonts

All are SIL Open Font License 1.1: commercial use yes, keep the license text. Source: npm, `@fontsource/…` or `@fontsource-variable/…`.

| Font | Author | Status | Use |
| --- | --- | --- | --- |
| Big Shoulders Display | Patric King, published by Google | Lab | Display |
| Instrument Sans | Instrument Sans Project Authors | Lab | Body |
| Titan One | Rodrigo Fuenzalida | Lab | Display, with Nunito |
| Rammetto One | Rammetto Project Authors | Live | Display, with Figtree |
| Bungee | Bungee Project Authors (David Jonathan Ross) | Lab | Display, with Schibsted Grotesk |
| Dela Gothic One | Dela Gothic Project Authors | Lab | Display, with Onest |
| Shrikhand | Jonny Pinhorn | Lab | Display, with Hanken Grotesk |
| Grandstander | Grandstander Project Authors (Etcetera Type Co) | Lab | Display, with Atkinson Hyperlegible Next |
| Anybody | Anybody Project Authors (Etcetera Type Co) | Lab | Display, with Familjen Grotesk |
| Caprasimo | Caprasimo Project Authors | Lab | **Titles only:** no ć |
| Lilita One | Juan Montoreano | Lab | **Titles only:** no ć |
| Figtree | Figtree Project Authors | Live | Body |
| Nunito, Schibsted Grotesk, Onest, Hanken Grotesk, Atkinson Hyperlegible Next, Familjen Grotesk, Gabarito, Outfit | Each font's Project Authors | Lab | Body |

Every other display font was checked against every letter in every category.

## Icons

| Set | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Phosphor | Phosphor Icons | MIT | Yes | License text | Live | npm `@phosphor-icons/react` |
| Fluent Emoji Flat | Microsoft | MIT | Yes | License text | Lab | npm `@iconify-json/fluent-emoji-flat` |
| Game-icons | Lorc, Delapouite, Faithtoken | CC BY 3.0 | Yes | **Required** | Lab | npm `@iconify-json/game-icons` |

Game-icons credit line: "Icons made by Lorc, Delapouite and Faithtoken, from game-icons.net, CC BY 3.0." Note any changes made. The artist of each icon is in `asset-lab/icons.generated.json`; Iconify drops the names, so look up new ones in github.com/game-icons/icons.

## Characters

| Set | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Critters | DiceBear | CC0 1.0 | Yes | No | Live | npm `@dicebear/styles` 11.2.1, `LICENSE.md`. Four in `src/assets/critters`, made with the seeds Bo, Priya, Mo, Ann |
| Jonna, Cutouts, Bears, Thumbs, Voxel art | DiceBear | CC0 1.0 | Yes | No | Lab | npm `@dicebear/styles` 11.2.1, `LICENSE.md` |
| Animal Pack Remastered (12 of 30) | Kenney | CC0 1.0 | Yes | No | Lab | GitHub mirror `shorepine/kenney`; original kenney.nl |

DiceBear licenses differ by style. Check `LICENSE.md` before using one not listed here.

The share pictures (`public/share/`) and app icons (`public/favicon.svg`, `apple-touch-icon.png`, `icon-*.png`) are ours, drawn from the Critters, sun rays and fonts listed here.

## Textures

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Sun rays | Guesswork | Ours | Yes | No | Live | `src/assets/rays.svg` |
| Torn paper, paper grain, comic dots, velvet, linen, pixel sky, brick studs, felt | Guesswork | Ours | Yes | No | Not used | Drawn in code by us, no outside images. Files are in the Subframe project |
| Paper grain, halftone dots | Guesswork | Ours | Yes | No | Lab | `asset-lab/lab.css` |
| Pattern Pack Lines (6) | Kenney | CC0 1.0 | Yes | No | Lab | GitHub mirror `shorepine/kenney`; original kenney.nl |

## Sound

Converted to mono MP3 so they play on every phone. In `asset-lab/assets/sfx`; the live ones are also in `src/assets/sfx`.

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Current effects | Guesswork | Ours, made in code | Yes | No | Live | `src/lib/sound.js` |
| fan, place | Kenney, Casino sounds | CC0 1.0 | Yes | No | Live | GitHub mirror `iwenzhou/kenney` |
| shuffle, slide, shove, chips | Kenney, Casino sounds | CC0 1.0 | Yes | No | Lab | GitHub mirror `iwenzhou/kenney` |
| jingle-steel | Kenney, Jingle sounds | CC0 1.0 | Yes | No | Live | GitHub mirror `iwenzhou/kenney` |
| jingle-pizzicato, jingle-sax | Kenney, Jingle sounds | CC0 1.0 | Yes | No | Lab | GitHub mirror `iwenzhou/kenney` |
| undo, question, correct, tick, open, close | Kenney, Interface Sounds 1.0 | CC0 1.0 | Yes | No | Lab | GitHub mirror `mge372585-png/kenney-audio-packs` |
| bong, wrong | Kenney, Interface Sounds 1.0 | CC0 1.0 | Yes | No | Live | GitHub mirror `mge372585-png/kenney-audio-packs` |
| stamp-soft | Kenney, Impact Sounds 1.0 | CC0 1.0 | Yes | No | Live | GitHub mirror `mge372585-png/kenney-audio-packs` |
| stamp-wood | Kenney, Impact Sounds 1.0 | CC0 1.0 | Yes | No | Lab | GitHub mirror `mge372585-png/kenney-audio-packs` |

kenney.nl is blocked here, so files came from GitHub copies that carry Kenney's CC0 license. **Still to do before the redesign goes live:** compare with the original pack on kenney.nl.

## Motion

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| All motion: deal, turn-over, stamp, head-shake, confetti, timer ring | Guesswork | Ours | Yes | No | Live | `src/styles/app.css` |
| Motion (library) | Motion | MIT | Yes | License text | Lab | npm `motion` |
| Lottie player (library) | Airbnb | MIT | Yes | License text | Lab | npm `lottie-web` |
| Howler (library) | James Simpson, GoldFire Studios | MIT | Yes | License text | Lab | npm `howler` |
| Realtime (library), with Phoenix and tslib | Supabase, Chris McCord, Microsoft | MIT, MIT, 0BSD | Yes | License text | Live | npm `@supabase/realtime-js` |
| Firebase Auth (library), with idb and tslib | Google, Jake Archibald, Microsoft | Apache-2.0, ISC, 0BSD | Yes | License text | Live | npm `firebase` |
| Google "G" mark on the sign-in button | Google | Trademark, allowed for sign-in buttons under Google's sign-in branding guidelines | Yes | No | Live | `src/components/Account.jsx` |

## Experiments with the look

Only in the pictures `node looks/draw.mjs <folder>` makes. None of it is in the game or on the lab page. Checked December 28, 2026.

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Bricolage Grotesque, Chango, Rubik, Rubik Mono One, Bagel Fat One, Fredoka, Pixelify Sans, Gaegu, Limelight, Darumadrop One, Courier Prime, Tilt Neon, Unbounded, Boogaloo, Righteous, Gasoek One, Skranji, Shrikhand, Mystery Quest, Rye, Saira Condensed | Each font's Project Authors | OFL 1.1 | Yes | License text | Pictures | npm `@fontsource/…`, `@fontsource-variable/…`. Not yet checked against every letter in the categories: Bagel Fat One and Chango have no ć |
| Gaze, Cameo, Patchwork, Open Peeps, Bears, Sprouts, Landscape, Planets, Voxel bot, Clay, Lorelei (by Lisa Wischofsky), Shadows, Pixelbot, Marbles, Thumbs | DiceBear; Open Peeps by Pablo Stanley | CC0 1.0 | Yes | No | Pictures | npm `@dicebear/styles` 11.2.1, `LICENSE.md` |
| Fluent Emoji (color, flat, high contrast) | Microsoft | MIT | Yes | License text | Pictures | npm `@iconify-json/fluent-emoji…` |
| Fish Pack, Tiny Dungeon, Shape Characters (some, in `looks/art`) | Kenney | CC0 1.0 | Yes | No | Pictures | GitHub mirror `shorepine/kenney`; original kenney.nl |
| Chewy | Sideshow | Apache-2.0 | Yes | License text | Pictures | npm `@fontsource/chewy` |
| Shooting Gallery (some, in `looks/art`) | Kenney | CC0 1.0 | Yes | No | Pictures | GitHub mirror `shorepine/kenney`; original kenney.nl |
| 3D models: Cube Pets, Food, Train, Furniture, Pirate, Nature. Only our photographs of them are kept, in `looks/art/*-home.png`, `*-turn.png` and `looks/hunkahunch/art` | Kenney | CC0 1.0 | Yes | No | Pictures | GitHub mirror `shorepine/kenney`; original kenney.nl |
| three.js (draws the 3D models) | three.js authors | MIT | Yes | License text | Pictures | npm `three` |
| Marbles, 24 faces saved as pictures in `looks/mumzle/art` | DiceBear | CC0 1.0 | Yes | No | Prototype | npm `@dicebear/styles` 11.2.1, `LICENSE.md` |
| Unbounded, Chewy, Fredoka, Bricolage Grotesque, loaded from Google Fonts by the prototypes | Their designers | OFL-1.1; Chewy Apache-2.0 | Yes | License text | Prototype | fonts.google.com |
| Rough.js (hand-drawn lines) | Preet Shihn | MIT | Yes | License text | Pictures | npm `roughjs` |

## Rejected or on hold

| Asset | Why |
| --- | --- |
| PlayStation icons (`@iconify-json/ps`) | Non-commercial |
| OpenMoji | CC BY-SA: changed versions must be shared under the same license |
| Hero Patterns | Could not confirm the license at its source |
| DiceBear Avataaars and Bottts | "Free for personal and commercial use", but no actual license text |
| Icons8 | Free use needs a visible link; otherwise paid. Owner decides |
| LottieFiles, Freesound, OpenGameArt | Blocked here, and licenses differ per file |
| Bagel Fat One, Chango | No ć, and others do the job better |
| Lucide, Material Design Icons, Big Shoulders Display, Instrument Sans, IBM Plex Mono, Young Serif | Used by the old game; not in the redesign |
