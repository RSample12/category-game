/**
 * What the phone remembers. Browsers can refuse storage (private windows, or none left), and the game
 * has to work all the same, so nothing here ever throws: reading gives null, and writing does nothing.
 */
/** The one-phone game that's on. */
export const GAME_KEY = 'category-detectives:v2';

export function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** `null` forgets it. */
export function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* it lasts until the page closes */
  }
}

/** Null when there is nothing, or nothing readable. */
export function readJson(key) {
  try {
    return JSON.parse(read(key));
  } catch {
    return null;
  }
}
export const writeJson = (key, value) => write(key, value === null ? null : JSON.stringify(value));
