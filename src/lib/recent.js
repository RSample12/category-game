/** The last few categories played, kept on this phone only, for "Played lately" on the home screen. */
import { getCategory } from '../data/categories.js';

const KEY = 'category-detectives:recent';
const OLD_KEY = 'category-detectives:last-game'; // written before the redesign: { categoryId, … }
const MAX = 3;

/** Newest first, no repeats, unknown categories dropped. */
export const addRecent = (list, id) => [id, ...list.filter((x) => x !== id)].slice(0, MAX);

export function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    const ids = Array.isArray(saved) ? saved : [JSON.parse(localStorage.getItem(OLD_KEY) || 'null')?.categoryId];
    return ids.filter((id) => getCategory(id)).slice(0, MAX);
  } catch {
    return [];
  }
}

export function saveRecent(id) {
  try {
    localStorage.setItem(KEY, JSON.stringify(addRecent(loadRecent(), id)));
  } catch {
    /* storage unavailable */
  }
}
