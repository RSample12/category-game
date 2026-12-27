import { useSyncExternalStore } from 'react';
import { showPool } from '../data/categories.js';
import { cleanOwn, isPlayable, mark } from '../data/own.js';
import { COMMUNITY } from './features.js';
import { askAnyone, askAsMe, getMe, setReports, sync, watchAccount } from './account.js';
import { borrow, getBorrowed, getMade, isFull, keepMade, removeMade } from './yours.js';

/**
 * Categories people shared with everyone. Looking, playing and saving need no account; sharing does.
 * The server only hands out what passed its check (server/pool.js).
 *   lists  { [which list]: { items: [{ code, own, saves }], more } }: what has been looked at so far
 *   shares how the ones you shared are doing, by category id (see `status` in server/pool.js), or null until known
 */
let state = { lists: {}, shares: null, open: true };
const listeners = new Set();
const set = (changes) => {
  state = { ...state, ...changes };
  listeners.forEach((f) => f());
};
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useCommunity = () => useSyncExternalStore(subscribe, () => state);

const known = new Map(); // everything seen since the page opened, by category id
/** Resolves to null when it worked, or why not. `more` adds the next page. */
export async function browse(sort, q = '', more = false) {
  const key = listKey(sort, q);
  const now = state.lists[key];
  const answer = await askAnyone('community', { sort, q, from: more ? now.items.length : 0 });
  if (!answer.list) return answer.error ?? 'offline';
  const fresh = answer.list.map((x) => ({ ...x, own: cleanOwn(x.own) })).filter((x) => x.own && isPlayable(x.own));
  for (const x of fresh) known.set(x.own.id, x);
  showPool([...known.values()].map((x) => x.own));
  const old = more ? now.items.filter((x) => !fresh.some((f) => f.code === x.code)) : [];
  set({ lists: { ...state.lists, [key]: { items: [...old, ...fresh], more: answer.more } } });
  return null;
}
export const listKey = (sort, q) => (q ? `?${q.toLowerCase()}` : sort);

/** The cards of a category somebody made, wherever it is from, to play it. */
export const ownOf = (id) => getMade(id) ?? known.get(id)?.own ?? getBorrowed().find((c) => c.id === id);
/** Before playing one that isn't saved: it has to survive a refresh. */
export function borrowIfNeeded(id) {
  const own = known.get(id)?.own;
  if (own && !getMade(id)) borrow(own);
}

/** The heart on one from the community. Returns false when there's no room for more. */
export function toggleKept(own) {
  const on = !getMade(own.id);
  if (on && isFull()) return false;
  if (on) keepMade(own);
  else removeMade(own.id);
  const seen = known.get(own.id);
  if (seen) {
    const next = { ...seen, saves: Math.max(0, seen.saves + (on ? 1 : -1)) };
    known.set(own.id, next);
    set({ lists: Object.fromEntries(Object.entries(state.lists).map(([k, l]) => [k, { ...l, items: l.items.map((x) => (x.own.id === own.id ? next : x)) }])) });
  }
  askAnyone('save', { code: own.pool, on });
  return true;
}
export const flag = async (code, reason) => (await askAnyone('flag', { code, reason })).error ?? null;

const takeShares = ({ shares, open, error }) => {
  if (shares && getMe()) set({ shares: Object.fromEntries(shares.map((s) => [s.id, s])), open });
  return error ?? null;
};
export const loadShares = async () => takeShares(await askAsMe('shares', {}));
/** Resolves to { share } or { error }. The check can take a while. */
export async function shareWithAll(id) {
  if (!(await sync())) return { error: 'offline' }; // so it's the newest cards that are checked
  const answer = await askAsMe('share', { id }, 30000);
  if (answer.share) set({ shares: { ...state.shares, [id]: answer.share }, lists: {} });
  else if (answer.error === 'offline') loadShares(); // it may have arrived all the same
  return answer;
}
export async function unshare(id) {
  const problem = takeShares(await askAsMe('unshare', { id }));
  if (!problem) set({ lists: {} });
  return problem;
}
/** Whether what you have now differs from what you last shared. */
export const isChanged = (share, own, name) => !!share.mark && share.mark !== mark({ ...own, from: name });

let who = null;
watchAccount(() => {
  const now = (COMMUNITY && getMe()?.name) || null;
  if (!!now === !!who) return;
  who = now;
  if (who) loadShares();
  else set({ shares: null });
});

/** The owner's list of what to check. Every one resolves to all that's left, or { error }. */
async function everything(pool, links) {
  if (pool.error || links.error) return { error: pool.error ?? links.error };
  setReports(pool.unsure.length + pool.flagged.length + links.reports.length);
  return { ...pool, links: links.reports };
}
export const getChecks = async () => everything(...(await Promise.all([askAsMe('checks', {}), askAsMe('reports', {})])));
/** `links` is what the page had: these don't change it. */
export const decide = async (op, body, links) => everything(await askAsMe(op, body), { reports: links });
export const reviewLink = async (code, down, pool) => everything(pool, await askAsMe('review', { code, down }));
