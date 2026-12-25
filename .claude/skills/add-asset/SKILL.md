---
name: add-asset
description: Add a font, icon, picture, character, texture, animation or sound to Guesswork. Checks the license, optimizes it, hosts it with the game and logs it. Use whenever any outside asset is about to enter the project, including the asset lab.
---
# Add an asset

The game is sold. If any step fails, stop and say why.

## 1. License
- Open the license **at the source**: the package's LICENSE file or the author's page. A search result or an npm `license` field is not enough, because it often covers only the code.
- Accept: CC0, OFL, MIT, ISC, Apache 2.0. Accept CC BY only if the credit will be shown.
- Reject: non-commercial, no-derivatives, share-alike, "free for personal use", no license, or unclear.
- Collections mix licenses. Check the exact style, file or icon.
- Paid, or needs an account or a visible link? Ask the owner first.
- No real people, brands or existing characters, whatever the license says.

## 2. Fit
- Is there already an approved asset for this job in `docs/ASSETS.md`? Use that.
- Fonts must have every letter used in the categories (`ć é í ô û ü`). Check the font file, not the preview.

## 3. Optimize
| Type | Target |
| --- | --- |
| Font | WOFF2, only the weights and alphabets used, under 40 KB each |
| Icon | SVG path or a named import, never a whole set |
| Picture | SVG, or WebP at twice the shown size, under 100 KB |
| Sound | Mono MP3 at 96 kbps, under 40 KB. `ffmpeg -i in.ogg -ac 1 -b:a 96k out.mp3` |
| Lottie | Under 50 KB, no embedded pictures |

## 4. Host it ourselves
- Try an exact-version npm package first (`npm install --save-exact`). Lab-only packages are dev dependencies; move one to `dependencies` when the game uses it.
- Otherwise put the file in `src/assets/`, or `asset-lab/assets/` if it is only a candidate.
- Never link to another site or CDN. The game must work without one.

## 5. Log it
Add a row to `docs/ASSETS.md`: name, author, license, commercial use, credit, status, source. If you rejected it, add it to the rejected table. For a candidate, also add it to `asset-lab/catalog.js`.
If credit is required, it must be visible in the game before the asset ships.

## 6. Check
`npm run build`, `npm run test:e2e`, then look at it at 360x640. Report the size added.
