import { setYours } from '../data/categories.js';
import { EMPTY, MAX_MADE, cleanKeep, merge, stamp } from '../data/keep.js';
import { cleanOwn, isPlayable } from '../data/own.js';
import { COMMUNITY } from './features.js';
import { readJson, writeJson } from './storage.js';
import { createStore } from './store.js';

/**
 * What this phone keeps: categories made here, ones friends sent, and the ones saved with a heart.
 * Somebody signed in has the same in their account (lib/account.js). Otherwise nothing leaves the
 * phone, except the cards of a category you play in a room.
 */
const KEY = 'guesswork:yours';
/** Null when there's nothing here, or nothing readable. */
const stored = () => {
  const keep = readJson(KEY);
  return keep && cleanKeep(keep);
};

/**
 * The last few categories played from the community without saving them, so a refresh or a rematch
 * still finds them. Only on this phone.
 */
const BORROWED = 'guesswork:borrowed';
const MAX_BORROWED = 3;
const remembered = COMMUNITY && readJson(BORROWED);
let borrowed = Array.isArray(remembered) ? remembered.map(cleanOwn).filter(Boolean) : [];

const yours = createStore(EMPTY);
export const useYours = yours.use;
/** The game has to know these cards before anything draws them. */
function take(next) {
  setYours([...borrowed, ...next.made.filter(isPlayable)]); // an unfinished one can't be dealt. Yours win
  yours.set(next);
}
take(stored() ?? EMPTY);

function put(next) {
  writeJson(KEY, { v: 1, ...next });
  take(next);
}

let onChange = () => {};
/** Tells the account about changes made here. */
export const whenChanged = (f) => {
  onChange = f;
};

/** Starts from what is stored, not from memory: the game can be open in two tabs. */
function change(fn) {
  const now = everything();
  put(stamp(now, { ...now, ...fn(now) }));
  onChange();
}

export const getMade = (id) => yours.get().made.find((c) => c.id === id);

export const keepMade = (own) =>
  change(({ made }) => ({ made: made.some((c) => c.id === own.id) ? made.map((c) => (c.id === own.id ? own : c)) : [own, ...made] }));
export const removeMade = (id) => change(({ made }) => ({ made: made.filter((c) => c.id !== id) }));
export const toggleSaved = (id) => change(({ saved }) => ({ saved: saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved] }));

export const isFull = () => yours.get().made.length >= MAX_MADE;

function setBorrowed(next) {
  borrowed = next;
  writeJson(BORROWED, borrowed);
  take({ ...yours.get() });
}
/** Playing one from the community. */
export const borrow = (own) => setBorrowed([own, ...borrowed.filter((c) => c.id !== own.id)].slice(0, MAX_BORROWED));
export const getBorrowed = () => borrowed;

/** For the account: everything here, what came back, and an empty phone after signing out. */
export const everything = () => stored() ?? yours.get();
export const takeIn = (theirs) => put(merge(everything(), cleanKeep(theirs)));
export const clearYours = () => {
  setBorrowed([]);
  put(EMPTY);
};
