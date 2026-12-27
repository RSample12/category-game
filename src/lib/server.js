/**
 * Asking our servers: the Supabase functions `rooms` and `people`. The dev server and the tests have their own,
 * in memory (server/dev.js), and test versions on Vercel have copies of the real ones (vite.config.js).
 *
 * Both of these are meant to be public: the key only says which project to ask, and opens nothing by itself.
 * Every table refuses it. Only the functions reach them, with a key that never leaves the server.
 */
export const SITE = 'https://tlzvlvwasjjxgaiqpopj.supabase.co';
export const KEY = 'sb_publishable_ugldKxmO1U5_H-5ocbxeMg_AAPP_6Og';
export const LOCAL = import.meta.env.DEV;

const PATIENCE = 12000; // ms

/** Resolves to the server's answer. No answer in time, or a broken one, counts as { error: 'offline' }. */
export async function post(server, body, wait = PATIENCE) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), wait);
  try {
    const res = await fetch(LOCAL ? `/__${server.replace('-preview', '')}` : `${SITE}/functions/v1/${server}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify(body),
      signal: stop.signal,
    });
    return res.ok ? await res.json() : { error: 'offline' };
  } catch {
    return { error: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
