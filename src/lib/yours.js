import { useSyncExternalStore } from 'react';
import { setYours } from '../data/categories.js';
import { EMPTY, cleanKeep, merge, stamp } from '../data/keep.js';
import { isPlayable } from '../data/own.js';

/**
 * What this phone keeps: categories made here, ones friends sent, and the ones saved with a heart.
 * Somebody signed in has the same in their account (lib/account.js). Otherwise nothing leaves the
 * phone, except the cards of a category you play in a room.
 */
const KEY = 'guesswork:yours';
const listeners = new Set();

function read() {
  try {
    return cleanKeep(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return null; // storage unavailable or broken
  }
}

let state = EMPTY;
const take = (next) => {
  state = next;
  setYours(state.made.filter(isPlayable)); // an unfinished one can't be dealt
};
take(read() ?? EMPTY);

function put(next) {
  take(next);
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state }));
  } catch {
    /* storage unavailable: it lasts until the page closes */
  }
  listeners.forEach((f) => f());
}

let onChange = () => {};
/** Tells the account about changes made here. */
export const whenChanged = (f) => {
  onChange = f;
};

/** Starts from what is stored, not from memory: the game can be open in two tabs. */
function change(fn) {
  const now = read() ?? state;
  put(stamp(now, { ...now, ...fn(now) }));
  onChange();
}

const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useYours = () => useSyncExternalStore(subscribe, () => state);
export const getMade = (id) => state.made.find((c) => c.id === id);

export const keepMade = (own) =>
  change(({ made }) => ({ made: made.some((c) => c.id === own.id) ? made.map((c) => (c.id === own.id ? own : c)) : [own, ...made] }));
export const removeMade = (id) => change(({ made }) => ({ made: made.filter((c) => c.id !== id) }));
export const toggleSaved = (id) => change(({ saved }) => ({ saved: saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved] }));

/** For the account: everything here, what came back, and an empty phone after signing out. */
export const everything = () => read() ?? state;
export const takeIn = (theirs) => put(merge(everything(), cleanKeep(theirs)));
export const clearYours = () => put(EMPTY);
