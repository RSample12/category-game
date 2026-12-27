import { useCallback, useEffect, useRef, useState } from 'react';
import { lend } from '../data/categories.js';
import { ask, codeInUrl, listen, putInUrl, saveName, saveSeat, savedSeat } from './api.js';

/** `at`: when this phone heard it, to carry the server's clock on from there. */
const dated = (room) => ({ ...room, at: Date.now() });

/** This phone's place in a room, kept up to date. `room` is the server's view for this player. */
export function useRoom() {
  const [seat, setSeatState] = useState(() => {
    const s = savedSeat();
    return s && s.code === codeInUrl() ? s : null; // a refresh comes back to the same seat
  });
  const [room, setRoom] = useState(null);
  const [here, setHere] = useState(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(null); // 'gone' or 'out': the room closed, or the others went on without this phone
  const now = useRef(null);
  now.current = seat;

  const setSeat = useCallback((next) => {
    now.current = next;
    setSeatState(next);
    saveSeat(next);
    putInUrl(next?.code ?? null);
    if (!next) {
      lend(null);
      setRoom(null);
      setHere(null);
    }
  }, []);

  /** Answers can arrive out of order: an older view never replaces a newer one. */
  const take = useCallback(
    (answer) => {
      setOffline(answer.error === 'offline');
      if (answer.room) setRoom((r) => (r && r.id === answer.room.id && r.v >= answer.room.v ? r : dated(answer.room)));
      if (answer.error === 'gone' || answer.error === 'out') {
        setSeat(null);
        setGone(answer.error);
      }
    },
    [setSeat],
  );

  const refresh = useCallback(async () => {
    const mine = now.current;
    if (!mine) return;
    const answer = await ask({ op: 'get', code: mine.code, token: mine.token });
    if (now.current?.token === mine.token) take(answer);
  }, [take]);

  useEffect(() => {
    if (seat && !room) refresh();
  }, [seat, room, refresh]);
  // Couldn't get in at first: keep trying.
  useEffect(() => {
    if (!seat || room || !offline) return undefined;
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [seat, room, offline, refresh]);
  const me = room?.players[room.you].id;
  useEffect(() => (room?.id && me ? listen(room.id, me, refresh, setHere) : undefined), [room?.id, me, refresh]);

  /** Create or join. Resolves to an error word, or null when this phone is in. */
  const enter = useCallback(
    async (body) => {
      setBusy(true);
      const answer = await ask(body);
      setBusy(false);
      if (answer.error) return answer.error;
      setGone(null);
      setOffline(false);
      saveName(body.name);
      setRoom(dated(answer.room));
      setSeat({ code: answer.room.code, token: answer.token, seen: 0 });
      return null;
    },
    [setSeat],
  );

  const move = useCallback(
    async (op, body = {}, quiet = false) => {
      const mine = now.current;
      if (!mine) return;
      if (!quiet) setBusy(true); // quiet: nobody tapped anything
      const answer = await ask({ ...body, op, code: mine.code, token: mine.token });
      if (!quiet) setBusy(false);
      if (now.current?.token === mine.token) take(answer);
    },
    [take],
  );

  const leave = useCallback(() => {
    const mine = now.current;
    setSeat(null);
    if (mine) ask({ op: 'leave', code: mine.code, token: mine.token });
  }, [setSeat]);

  const putAway = useCallback((deal) => setSeat({ ...now.current, seen: deal }), [setSeat]);
  return { seat, room, here, offline, busy, gone, enter, move, leave, putAway };
}
