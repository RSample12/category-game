/**
 * Categories people make themselves. Kept small, the way they are stored and sent to a room:
 *   { id: 'own-…', name, color, icon, cards: [names], from?: whoever made it, pool?: its code in the community }
 * `toCategory` turns that into the same shape as the game's own (see categories.js).
 * The room server uses this too, so nothing here may depend on a browser.
 */
export const MIN_CARDS = 12;
export const MAX_CARDS = 21; // seven full rows of three, like every other category
export const MAX_CARD = 22; // characters on one card
export const MAX_WORD = 13; // letters in one word: longer ones don't fit across a card
export const MAX_NAME = 20;
export const MAX_PERSON = 14; // a player's name
export const COLORS = ['characters', 'animals', 'food', 'people', 'places', 'movies']; // the themes' colors in app.css

export const tidy = (text) => text.replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim();
const same = (text) => tidy(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const longWord = (text) => text.split(/[\s-]+/).find((w) => w.length > MAX_WORD);
const short = (text) => (text.length > 16 ? `${text.slice(0, 15)}…` : text);

export const newOwn = () => ({
  id: `own-${[...crypto.getRandomValues(new Uint8Array(12))].map((n) => n.toString(16).padStart(2, '0')).join('')}`,
  name: '',
  color: 'people',
  icon: 'cake',
  cards: [],
});

/** Why `card` can't join `others`, in words for the person typing it, or null. */
export function cardProblem(card, others) {
  if (card.length > MAX_CARD) return `“${short(card)}” is too long. ${MAX_CARD} letters is the most.`;
  if (longWord(card)) return `“${short(longWord(card))}” is too long a word for a card.`;
  if (others.some((o) => same(o) === same(card))) return `${card} is already in.`;
  return null;
}

/** Adds as many of `names` as fit. Returns { cards, problem }: the first thing that went wrong. */
export function addCards(cards, names) {
  const out = [...cards];
  let problem = null;
  for (const name of names.map(tidy).filter(Boolean)) {
    const wrong = out.length >= MAX_CARDS ? `${MAX_CARDS} cards is the most.` : cardProblem(name, out);
    if (wrong) problem ??= wrong;
    else out.push(name);
  }
  return { cards: out, problem };
}

/** A pasted list: one card per line, or between commas when it is all on one line. */
export const splitList = (text) => text.split(/[\r\n]/.test(text.trim()) ? /[\r\n]+/ : /[,;\t]/);

export const isPlayable = (own) => own.cards.length >= MIN_CARDS;

/** Checks something from storage or from a phone. Returns a clean copy, or null if it can't be used. */
export function cleanOwn(x) {
  if (!x || typeof x !== 'object' || !/^own-[a-z0-9]{8,40}$/.test(x.id) || !Array.isArray(x.cards)) return null;
  const from = typeof x.from === 'string' && tidy(x.from).slice(0, MAX_PERSON).trim();
  const { cards } = addCards([], x.cards.slice(0, MAX_CARDS).filter((c) => typeof c === 'string'));
  return {
    id: x.id,
    name: typeof x.name === 'string' ? tidy(x.name).slice(0, MAX_NAME).trim() : '',
    color: COLORS.includes(x.color) ? x.color : COLORS[0],
    icon: /^[a-z]{2,20}$/.test(x.icon) ? x.icon : 'cake',
    cards,
    ...(from && { from }),
    ...(from && /^[a-z0-9]{10}$/.test(x.pool) && { pool: x.pool }),
  };
}

export const toCategory = ({ id, name, color, icon, cards, from, pool }) => ({
  id,
  name: name || 'No name yet',
  blurb: pool ? `By ${from}` : from ? `From ${from}` : 'Made by you',
  themes: [color],
  icon,
  own: true,
  from,
  pool,
  items: cards.map((card, i) => ({ id: `${id}-${i}`, name: card })),
});

/** Everything about a category that others see, as one text: two with the same mark look the same. */
export const mark = ({ name, color, icon, from, cards }) => [name, color, icon, from, ...cards].join('\n');
