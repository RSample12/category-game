import { useSyncExternalStore } from 'react';
import { askAsMe, askAnyone, getMe, sync, watchAccount } from './account.js';
import { FRIENDS } from './features.js';
import { fullLink } from './site.js';

/**
 * Friends, and what they sent that hasn't been looked at. Only for somebody signed in. Nothing of this
 * stays on the phone: { friends: [{ key, name, monster }], gifts: [{ code, key, name, color, icon, cards }] },
 * where a gift's `key` says which friend. `ready` is false until it has loaded once.
 */
const NONE = { friends: [], gifts: [], ready: false };
let circle = NONE;
const listeners = new Set();
const set = (next) => {
  circle = next;
  listeners.forEach((f) => f());
};
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useCircle = () => useSyncExternalStore(subscribe, () => circle);

/** Takes in an answer that holds the whole circle. Returns why it didn't, or null. */
function take({ friends, gifts, error }) {
  if (friends && getMe()) set({ friends, gifts, ready: true });
  return error ?? null;
}
export const loadCircle = async () => take(await askAsMe('friends', {}));

let known = false;
watchAccount(() => {
  const now = FRIENDS && !!getMe()?.name;
  if (now === known) return;
  known = now;
  if (now) loadCircle();
  else set(NONE);
});
document.addEventListener('visibilitychange', () => !document.hidden && known && loadCircle());

/** The link that makes whoever opens it a friend. `fresh` gets a new one, and the old one stops. */
export async function inviteLink(fresh = false) {
  const { code, error } = await askAsMe('invite', { fresh });
  return code ? { url: fullLink(`/friend?friend=${code}`) } : { error };
}
export const inviteInUrl = () => {
  const code = new URLSearchParams(window.location.search).get('friend') ?? '';
  return FRIENDS && /^[a-z0-9]{10}$/.test(code) ? code : null;
};
export const meet = (code) => askAnyone('meet', { code });
/** These three resolve to null when it worked, or why not. */
export async function befriend(code) {
  const { error } = await askAsMe('befriend', { code });
  if (!error) await loadCircle();
  return error ?? null;
}
export const unfriend = async (key, block) => take(await askAsMe('unfriend', { key, block }));
export async function sendTo(key, id) {
  if (!(await sync())) return 'offline'; // so it's the newest cards they get
  return (await askAsMe('send', { key, id })).error ?? null;
}
/** Something a friend sent has been looked at. */
export function got(code) {
  if (!circle.gifts.some((g) => g.code === code)) return;
  set({ ...circle, gifts: circle.gifts.filter((g) => g.code !== code) });
  askAsMe('got', { code });
}

/** Gifts this phone hasn't announced yet. Asking counts as announcing them. */
const NOTED = 'guesswork:noted';
export function news(gifts) {
  try {
    const seen = JSON.parse(localStorage.getItem(NOTED)) ?? [];
    localStorage.setItem(NOTED, JSON.stringify(gifts.map((g) => g.code)));
    return gifts.filter((g) => !seen.includes(g.code));
  } catch {
    return []; // no storage: the dot on the monster has to do
  }
}
