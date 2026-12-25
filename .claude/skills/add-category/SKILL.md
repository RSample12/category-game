---
name: add-category
description: Validate and add a card category to Guesswork, or check a proposed list of names. Use when asked to add, change or review a category or its cards.
---
# Add a category

## 1. Check the idea
A good category gives players something to ask. Try five yes/no questions that split the 21 cards roughly in half, such as "Is it alive?" or "Is it bigger than a car?". If you cannot find five, suggest a better theme.

The names must be:
- known to most adults, and distinct: no two cards that every question treats the same
- 21 in total, each up to 22 characters, no word over 13 letters
- spelled the official way, with accents
- free of slurs, tragedies and living private people

**Ask the owner first** if the category is built on brands, characters or living people. The game is sold, and those carry legal risk.

## 2. Add it
1. In `src/data/categories.js`, add `define('id', 'Name', 'Short blurb.', [ …21 names… ])` to its main theme. If it fits another theme too, add it to `ALSO_IN`. There is no room for another theme: eight filters is the most that fit. The id is lowercase and permanent. Do not rename or reuse an existing id: saved games depend on it.
2. In `src/data/categoryIcons.js`, import a Phosphor icon from `@phosphor-icons/react` and add it under the same id. Do not reuse one.
3. If the asset lab should show it, add its icons in `scripts/build-lab-icons.mjs` and `asset-lab/main.jsx`, then run `npm run lab:icons`.

## 3. Validate
```bash
npm run check:categories
npm test && npm run test:unit
```
Then start the game, open the new category at 360x640 and look for names that wrap badly or are cut off, stamped and unstamped. The board must not scroll.

## 4. Report
The 21 names, the five test questions, and anything you were unsure about.
