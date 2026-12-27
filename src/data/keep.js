import { isOurs } from './categories.js';
import { cleanOwn } from './own.js';

/**
 * Everything somebody keeps, on a phone and in their account:
 *   { made: [own category], saved: [category id], at: { id: when it last changed, in ms } }
 * An id in `at` that is in neither list was removed. That is what lets two phones agree: for each id,
 * whoever touched it last is right. The server uses this too, so nothing here may depend on a browser.
 */
export const EMPTY = { made: [], saved: [], at: {} };
export const MAX_MADE = 200;
const MAX_IDS = 1000;
const OLD = 1; // kept before times were noted

const when = (x, id) => x.at[id] ?? (x.saved.includes(id) || x.made.some((c) => c.id === id) ? OLD : 0);

/** Checks something from storage, a phone or the server. */
export function cleanKeep(x) {
  const list = (v) => (Array.isArray(v) ? v : []);
  const made = new Map(list(x?.made).slice(0, MAX_MADE).map(cleanOwn).filter(Boolean).map((c) => [c.id, c]));
  const at = {};
  for (const [id, t] of Object.entries(x?.at ?? {}).slice(0, MAX_IDS)) {
    if ((isOurs(id) || /^own-[a-z0-9]{8,40}$/.test(id)) && Number.isSafeInteger(t) && t > 0) at[id] = t;
  }
  return { made: [...made.values()], saved: [...new Set(list(x?.saved))].filter(isOurs), at };
}

/** Both together. `a` decides the order; what only `b` has goes first, like anything new. */
export function merge(a, b) {
  const at = {};
  const from = {}; // the side that is right about each id
  for (const id of new Set([a, b].flatMap((x) => [...Object.keys(x.at), ...x.saved, ...x.made.map((c) => c.id)]))) {
    from[id] = when(b, id) > when(a, id) ? b : a;
    at[id] = when(from[id], id);
  }
  const join = (key, idOf) => {
    const right = (x) => x[key].filter((c) => from[idOf(c)] === x);
    const theirs = new Map(right(b).map((c) => [idOf(c), c]));
    const mine = new Map(right(a).map((c) => [idOf(c), c]));
    const known = a[key].map(idOf);
    return [
      ...[...theirs].filter(([id]) => !known.includes(id)).map(([, c]) => c),
      ...known.map((id) => mine.get(id) ?? theirs.get(id)).filter(Boolean),
    ];
  };
  return { made: join('made', (c) => c.id), saved: join('saved', (id) => id), at };
}

/** `next` with a new time on everything that differs from `prev`. */
export function stamp(prev, next, now = Date.now()) {
  const at = { ...next.at };
  const look = (x, id) => JSON.stringify([x.saved.includes(id), x.made.find((c) => c.id === id)]);
  for (const id of new Set([prev, next].flatMap((x) => [...x.saved, ...x.made.map((c) => c.id)]))) {
    if (look(prev, id) !== look(next, id)) at[id] = Math.max(now, when(prev, id) + 1);
  }
  return { ...next, at };
}
