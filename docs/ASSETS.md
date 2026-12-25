# Asset log

Every font, picture, sound and animation in the game or the asset lab. The game will be sold, so everything here allows commercial use. If an asset has no row, it does not ship.

**Status:** *Live* is in the game today. *Lab* is only on `/asset-lab`, waiting to be chosen. *Picked* is chosen for the redesign (`docs/DIRECTION.md`) but not in the game yet.

**Credits owed when shipped:** "Required" means it must appear on a credits screen or in the license list shipped with the game. OFL fonts must also ship with their license file, and cannot be sold on their own.

## Fonts

All are SIL Open Font License 1.1: commercial use yes, keep the license text. Source: npm, `@fontsource/…` or `@fontsource-variable/…`.

| Font | Author | Status | Use |
| --- | --- | --- | --- |
| Big Shoulders Display | Patric King, published by Google | Live | Display |
| Instrument Sans | Instrument Sans Project Authors | Live | Body |
| IBM Plex Mono | IBM | Live | Small labels |
| Young Serif (`public/fonts`) | Young Serif Project Authors | Live | Title |
| Titan One | Rodrigo Fuenzalida | Lab | Display, with Nunito |
| Rammetto One | Rammetto Project Authors | Picked | Display, with Figtree |
| Bungee | Bungee Project Authors (David Jonathan Ross) | Lab | Display, with Schibsted Grotesk |
| Dela Gothic One | Dela Gothic Project Authors | Lab | Display, with Onest |
| Shrikhand | Jonny Pinhorn | Lab | Display, with Hanken Grotesk |
| Grandstander | Grandstander Project Authors (Etcetera Type Co) | Lab | Display, with Atkinson Hyperlegible Next |
| Anybody | Anybody Project Authors (Etcetera Type Co) | Lab | Display, with Familjen Grotesk |
| Caprasimo | Caprasimo Project Authors | Lab | **Titles only:** no ć |
| Lilita One | Juan Montoreano | Lab | **Titles only:** no ć |
| Figtree | Figtree Project Authors | Picked | Body |
| Nunito, Schibsted Grotesk, Onest, Hanken Grotesk, Atkinson Hyperlegible Next, Familjen Grotesk, Gabarito, Outfit | Each font's Project Authors | Lab | Body |

Every other display font was checked against every letter in every category.

## Icons

| Set | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Lucide | Lucide contributors | ISC | Yes | License text | Live | npm `lucide-react` |
| Material Design Icons (category icons) | Pictogrammers | Apache 2.0 | Yes | License text | Live | pictogrammers.com |
| Phosphor | Phosphor Icons | MIT | Yes | License text | Picked | npm `@phosphor-icons/react` |
| Fluent Emoji Flat | Microsoft | MIT | Yes | License text | Lab | npm `@iconify-json/fluent-emoji-flat` |
| Game-icons | Lorc, Delapouite, Faithtoken | CC BY 3.0 | Yes | **Required** | Lab | npm `@iconify-json/game-icons` |

Game-icons credit line: "Icons made by Lorc, Delapouite and Faithtoken, from game-icons.net, CC BY 3.0." Note any changes made. The artist of each icon is in `asset-lab/icons.generated.json`; Iconify drops the names, so look up new ones in github.com/game-icons/icons.

## Characters

| Set | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Critters | DiceBear | CC0 1.0 | Yes | No | Picked | npm `@dicebear/styles` 11.2.1, `LICENSE.md` |
| Jonna, Cutouts, Bears, Thumbs, Voxel art | DiceBear | CC0 1.0 | Yes | No | Lab | npm `@dicebear/styles` 11.2.1, `LICENSE.md` |
| Animal Pack Remastered (12 of 30) | Kenney | CC0 1.0 | Yes | No | Lab | GitHub mirror `shorepine/kenney`; original kenney.nl |

DiceBear licenses differ by style. Check `LICENSE.md` before using one not listed here.

## Textures

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Sun rays | Guesswork | Ours | Yes | No | Picked | `asset-lab/lab.css` |
| Torn paper, paper grain, comic dots, velvet, linen, pixel sky, brick studs, felt | Guesswork | Ours | Yes | No | Design trial | Drawn in code by us, no outside images. Files are in the Subframe project |
| Paper grain, halftone dots | Guesswork | Ours | Yes | No | Lab | `asset-lab/lab.css` |
| Pattern Pack Lines (6) | Kenney | CC0 1.0 | Yes | No | Lab | GitHub mirror `shorepine/kenney`; original kenney.nl |

## Sound

Converted to mono MP3 so they play on every phone. In `asset-lab/assets/sfx`.

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Current effects | Guesswork | Ours, made in code | Yes | No | Live | `src/lib/sound.js` |
| fan, place | Kenney, Casino sounds | CC0 1.0 | Yes | No | Picked | GitHub mirror `iwenzhou/kenney` |
| shuffle, slide, shove, chips | Kenney, Casino sounds | CC0 1.0 | Yes | No | Lab | GitHub mirror `iwenzhou/kenney` |
| jingle-steel | Kenney, Jingle sounds | CC0 1.0 | Yes | No | Picked | GitHub mirror `iwenzhou/kenney` |
| jingle-pizzicato, jingle-sax | Kenney, Jingle sounds | CC0 1.0 | Yes | No | Lab | GitHub mirror `iwenzhou/kenney` |
| undo, question, correct, tick, open, close | Kenney, Interface Sounds 1.0 | CC0 1.0 | Yes | No | Lab | GitHub mirror `mge372585-png/kenney-audio-packs` |
| bong, wrong | Kenney, Interface Sounds 1.0 | CC0 1.0 | Yes | No | Picked | GitHub mirror `mge372585-png/kenney-audio-packs` |
| stamp-soft | Kenney, Impact Sounds 1.0 | CC0 1.0 | Yes | No | Picked | GitHub mirror `mge372585-png/kenney-audio-packs` |
| stamp-wood | Kenney, Impact Sounds 1.0 | CC0 1.0 | Yes | No | Lab | GitHub mirror `mge372585-png/kenney-audio-packs` |

kenney.nl is blocked here, so files came from GitHub copies that carry Kenney's CC0 license. Before shipping any, compare with the original pack on kenney.nl.

## Motion

| Asset | Author | License | Commercial | Credit | Status | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Confetti, timer ring | Guesswork | Ours | Yes | No | Picked | `asset-lab/lottie.js` |
| Motion (library) | Motion | MIT | Yes | License text | Lab | npm `motion` |
| Lottie player (library) | Airbnb | MIT | Yes | License text | Lab | npm `lottie-web` |
| Howler (library) | James Simpson, GoldFire Studios | MIT | Yes | License text | Lab | npm `howler` |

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
