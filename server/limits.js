/**
 * How often one internet connection may ask for something, so a script can't fill the database or try
 * every room code. Generous on purpose: a whole class can share one connection. Moves in a game aren't
 * counted here, only by `flood`, which costs nothing. Runs on the server:
 *   who  stands for the connection (see connectionOf)
 *   hit  hit(key, seconds) -> how many times this key was hit in its current stretch of time
 */
const MINUTE = 60;
const LIMITS = {
  rooms: { create: [40, 10 * MINUTE], look: [120, 10 * MINUTE], join: [120, 10 * MINUTE] },
  people: { hello: [60, 10 * MINUTE], name: [60, 10 * MINUTE], link: [120, 10 * MINUTE], open: [120, 10 * MINUTE], sync: [600, 10 * MINUTE], report: [10, 60 * MINUTE], meet: [120, 10 * MINUTE], invite: [60, 10 * MINUTE], befriend: [60, 10 * MINUTE], unfriend: [120, 10 * MINUTE], send: [300, 10 * MINUTE], got: [300, 10 * MINUTE], friends: [600, 10 * MINUTE], shares: [600, 10 * MINUTE], share: [30, 180 * MINUTE], unshare: [60, 10 * MINUTE], community: [600, 10 * MINUTE], save: [300, 10 * MINUTE], flag: [10, 60 * MINUTE] },
};

export async function tooMany(server, op, who, hit) {
  const limit = Object.hasOwn(LIMITS[server], op) && LIMITS[server][op];
  if (!limit) return false;
  try {
    return (await hit(`${server}:${op}:${who}`, limit[1])) > limit[0];
  } catch (e) {
    console.error(e); // counting must never be what stops a game
    return false;
  }
}

/** The rough limit on everything, kept in the server's memory. */
const MOST = 900;
let seen = new Map();
let since = 0;
export function flood(who, now = Date.now(), most = MOST) {
  if (now - since > MINUTE * 1000) {
    seen = new Map();
    since = now;
  }
  const n = (seen.get(who) ?? 0) + 1;
  seen.set(who, n);
  return n > most;
}

/** A code for an address that can't be turned back into it. One home has many IPv6 addresses but one start. */
export async function connectionOf(ip, secret) {
  let part = ip;
  if (ip.includes(':') && !ip.includes('.')) {
    const [head, tail] = ip.split('::');
    const start = head.split(':').filter(Boolean);
    const end = tail === undefined ? [] : tail.split(':').filter(Boolean);
    part = [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill('0'), ...end].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
  }
  const bytes = (s) => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sum = new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(`connection ${part}`)));
  return [...sum.slice(0, 12)].map((n) => n.toString(16).padStart(2, '0')).join('');
}
