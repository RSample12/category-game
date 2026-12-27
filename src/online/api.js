import { fullLink } from '../lib/site.js';
import { KEY, LOCAL, SITE, post } from '../lib/server.js';
import { read, readJson, write, writeJson } from '../lib/storage.js';
import { lend } from '../data/categories.js';

const ROOMS = import.meta.env.VITE_ROOMS || 'rooms'; // test versions have a server of their own: see vite.config.js
const KIT = 2; // which rooms this version can play in (server/rooms.js)

/** Sends one request to the room server. No answer in time counts as { error: 'offline' }. */
export async function ask(body) {
  const answer = await post(ROOMS, { kit: KIT, ...body });
  lend(answer.room?.own ?? answer.own, true); // before anything draws it
  return answer;
}

/**
 * Calls `onChange` when the room may have changed: right away when the server says so, and every few
 * seconds in case that message got lost. `onHere` gets the ids of the players who have the room open,
 * or null while that isn't known. Only "something changed" is ever sent this way, never what.
 */
export function listen(roomId, me, onChange, onHere) {
  let over = false;
  let live = false;
  let timer = 0;
  let close = () => {};
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!document.hidden) await onChange();
      if (!over) again();
    }, LOCAL ? 700 : live ? 15000 : 4000);
  };
  const wake = () => !document.hidden && onChange();
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  again();

  if (!LOCAL) {
    import('@supabase/realtime-js')
      .then(({ RealtimeClient }) => {
        if (over) return;
        const client = new RealtimeClient(`${SITE.replace('http', 'ws')}/realtime/v1`, { params: { apikey: KEY } });
        const channel = client.channel(`room-${roomId}`, { config: { presence: { key: me } } });
        close = () => client.disconnect();
        channel
          .on('broadcast', { event: 'changed' }, () => onChange())
          .on('presence', { event: 'sync' }, () => onHere(Object.keys(channel.presenceState())))
          .subscribe((status) => {
            live = status === 'SUBSCRIBED';
            if (live) {
              channel.track({});
              onChange(); // anything missed while away
            } else onHere(null);
            if (!over) again();
          });
      })
      .catch(() => {}); // asking every few seconds still works
  }
  return () => {
    over = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
    close();
  };
}

export const savedName = () => read('guesswork:name') ?? '';
export const saveName = (name) => write('guesswork:name', name);
/** Has a game been finished online on this phone? Then Home stops offering the rules (Setup.jsx). */
export const hasPlayed = () => read('guesswork:played') !== null;
export const markPlayed = () => write('guesswork:played', '1');
/** This phone's seat: { code, token, seen } where `seen` is the last deal whose secret was put away. */
export const savedSeat = () => {
  const s = readJson('guesswork:room');
  return typeof s?.code === 'string' && typeof s.token === 'string' ? s : null;
};
export const saveSeat = (seat) => writeJson('guesswork:room', seat);

/** The room in this page's address, if any. */
export const codeInUrl = () => {
  const code = new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? '';
  return /^[A-Z]{4}$/.test(code) ? code : null;
};
export const putInUrl = (code) => window.history.replaceState(window.history.state, '', code ? `/?room=${code}` : '/');
export const roomLink = (code) => fullLink(`/join?room=${code}`);
