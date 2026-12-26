import { useSyncExternalStore } from 'react';
import { clearYours, everything, takeIn, whenChanged } from './yours.js';
import { fullLink } from './site.js';

/**
 * An account is optional: it keeps your categories off this phone too, and gives them links to send.
 * `me` is { name, monster } while signed in (the name is '' until it's picked), or null. For the owner
 * it also has `reports`, how many links are waiting to be checked.
 * The phone always works from its own copy; `sync` swaps changes with the account now and then.
 */
const SITE = 'https://tlzvlvwasjjxgaiqpopj.supabase.co';
const KEY = 'sb_publishable_ugldKxmO1U5_H-5ocbxeMg_AAPP_6Og'; // public: it only says which project to ask
const PEOPLE = import.meta.env.VITE_PEOPLE || 'people';
const LOCAL = import.meta.env.DEV; // the dev server and the tests have accounts of their own (server/dev.js)
const STORED = 'guesswork:account';

let me = null;
try {
  const x = JSON.parse(localStorage.getItem(STORED));
  if (x && typeof x.name === 'string') me = { name: x.name, monster: x.monster | 0, ...(x.reports >= 0 && { reports: x.reports }) };
} catch {
  /* storage unavailable: signed out */
}
const listeners = new Set();
function setMe(next) {
  me = next;
  try {
    if (me) localStorage.setItem(STORED, JSON.stringify(me));
    else localStorage.removeItem(STORED);
  } catch {
    /* it lasts until the page closes */
  }
  listeners.forEach((f) => f());
}
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const watchAccount = (f) => {
  subscribe(f);
  f();
};
export const getMe = () => me;
export const useAccount = () => useSyncExternalStore(subscribe, () => me);

/** Google's part, loaded on first use. Its popup only opens straight from a tap, so load before that. */
let google = null;
export function prepare() {
  google ??= (LOCAL ? import('./googleDev.js') : import('./google.js'))
    .then(async (g) => {
      await g.ready();
      return g;
    })
    .catch((e) => {
      google = null; // offline: try again next time
      throw e;
    });
  return google;
}

async function ask(op, body, token) {
  const stop = new AbortController();
  const t = setTimeout(() => stop.abort(), 12000);
  try {
    const res = await fetch(LOCAL ? '/__people' : `${SITE}/functions/v1/${PEOPLE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ op, token, ...body }),
      signal: stop.signal,
    });
    return res.ok ? await res.json() : { error: 'offline' };
  } catch {
    return { error: 'offline' };
  } finally {
    clearTimeout(t);
  }
}
/** For what needs no account. */
export const askAnyone = (op, body) => ask(op, body);
/** Asks as whoever is signed in. If the account is gone, this phone goes back to keeping its own. */
export async function askAsMe(op, body) {
  let token;
  try {
    const g = await prepare();
    token = await g.token();
  } catch {
    return { error: 'offline' };
  }
  const answer = token ? await ask(op, body, token) : { error: 'who' };
  if (answer.error === 'who' || answer.error === 'gone') setMe(null);
  return answer;
}

// Nothing may change under a game: a category deleted on another phone could be the one being played.
let held = false;
let again = 0;
let busy = null;
/** Swaps changes with the account. Resolves to true when both have everything. */
export function sync(op = 'sync') {
  clearTimeout(again);
  busy = (busy ?? Promise.resolve()).then(async () => {
    if (op === 'sync' && (!me || held)) return false;
    const answer = await askAsMe(op, { keep: everything() });
    if (answer.error) return false;
    if (!held) takeIn(answer.keep);
    setMe(answer.me);
    return true;
  });
  return busy;
}
export function hold(on) {
  if (held === on) return;
  held = on;
  if (!on && me) sync();
}
const soon = () => {
  clearTimeout(again);
  if (me) again = setTimeout(sync, LOCAL ? 100 : 1500);
};
whenChanged(soon);
document.addEventListener('visibilitychange', () => me && sync()); // leaving: send the last changes; back: get theirs
window.addEventListener('online', soon);

/** Call straight from a tap. Returns null when it worked, or why not. */
export async function signIn(g) {
  try {
    await g.signIn();
  } catch (e) {
    return why(e);
  }
  return (await sync('hello')) ? null : 'offline';
}
const why = ({ code }) =>
  /popup-closed|cancelled/.test(code) ? 'closed' : /popup-blocked|not-supported|web-storage/.test(code) ? 'blocked' : /network/.test(code) ? 'offline' : 'failed';

export async function setName(name, monster) {
  const answer = await askAsMe('name', { name, monster });
  if (answer.me) setMe(answer.me);
  return answer.error ?? null;
}
/** The link to one of your categories, with its newest cards. */
export async function linkTo(id) {
  if (!(await sync())) return { error: 'offline' };
  const { code, error } = await askAsMe('link', { id });
  return code ? { url: fullLink(`/category?gift=${code}`) } : { error };
}
/** The account keeps everything; the phone starts empty, so the next person's stay their own. */
export async function signOut() {
  if (!(await sync())) return 'offline';
  setMe(null);
  await (await prepare()).leave();
  clearYours();
  return null;
}
/** Deletes the account and its links. This phone keeps its categories. Call straight from a tap. */
export async function deleteAccount(g) {
  try {
    await g.confirm();
  } catch (e) {
    return why(e);
  }
  const { forgotten } = await askAsMe('forget', {});
  if (!forgotten) return 'offline';
  await g.erase().catch(() => g.leave()); // ours is gone either way
  setMe(null);
  return null;
}

/** A category somebody sent. */
export const giftInUrl = () => {
  const code = new URLSearchParams(window.location.search).get('gift') ?? '';
  return /^[a-z0-9]{10}$/.test(code) ? code : null;
};
export const openGift = (code) => ask('open', { code });
/** Resolves to null when it arrived. */
export const reportGift = async (code, reason) => (await ask('report', { code, reason })).error ?? null;

/** The owner's: every reported link, and what to do with one. Both resolve to { reports } or { error }. */
const reports = async (op, body) => {
  const answer = await askAsMe(op, body);
  if (answer.reports && me) setMe({ ...me, reports: answer.reports.length });
  return answer;
};
export const getReports = () => reports('reports', {});
export const review = (code, down) => reports('review', { code, down });

if (me) sync();
