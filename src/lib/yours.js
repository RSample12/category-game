import { useSyncExternalStore } from 'react';
import { isOurs, setYours } from '../data/categories.js';
import { cleanOwn, isPlayable } from '../data/own.js';

/**
 * What this phone keeps: categories made here and the ones saved with a heart. Nothing leaves the phone,
 * except the cards of a category you play in a room.
 *   { made: [own category, newest first], saved: [category id, newest first] }
 */
const KEY = 'guesswork:yours';
const EMPTY = { made: [], saved: [] };
const listeners = new Set();

function read() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    return {
      made: Array.isArray(x?.made) ? x.made.map(cleanOwn).filter(Boolean) : [],
      saved: Array.isArray(x?.saved) ? [...new Set(x.saved)].filter(isOurs) : [],
    };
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

/** Starts from what is stored, not from memory: the game can be open in two tabs. */
function change(fn) {
  take(fn(read() ?? state));
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state }));
  } catch {
    /* storage unavailable: it lasts until the page closes */
  }
  listeners.forEach((f) => f());
}

const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useYours = () => useSyncExternalStore(subscribe, () => state);
export const getMade = (id) => state.made.find((c) => c.id === id);

export const keepMade = (own) =>
  change(({ made, saved }) => ({
    saved,
    made: made.some((c) => c.id === own.id) ? made.map((c) => (c.id === own.id ? own : c)) : [own, ...made],
  }));
export const removeMade = (id) => change(({ made, saved }) => ({ saved, made: made.filter((c) => c.id !== id) }));
export const toggleSaved = (id) =>
  change(({ made, saved }) => ({ made, saved: saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved] }));
