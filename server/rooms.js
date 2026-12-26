/**
 * Rooms: two phones, one game. This runs on the server and is the only thing that ever sees both
 * secrets. A phone sends one request per move and gets back its own view of the room (`viewFor`),
 * which never holds the other player's card until the game is over.
 *
 * The rules are the game's own (src/game/engine.js). Nothing here knows about Supabase:
 *   db      get(code) -> { v, data } | null, insert(code, data) -> bool, update(code, v, data) -> bool, remove(code)
 *   notify  told a room's id whenever it changes, so the other phone can ask for its view
 * A move is checked against the turn it was made on, so a request sent twice counts once.
 */
import { createInitialState, dealSecrets, reducer, remainingIds } from '../src/game/engine.js';
import { getCategory, isOurs, lend } from '../src/data/categories.js';
import { cleanOwn, isPlayable } from '../src/data/own.js';

export const SEATS = 2;
const NAME_MAX = 14;
const LETTERS = 'BCDFGHJKLMNPRSTVWZ'; // no vowels, so a code never spells anything; none that sound or look alike

const fail = (error) => ({ error });
const newCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map((n) => LETTERS[n % LETTERS.length]).join('');
const fair = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const cleanCode = (c) => (typeof c === 'string' && /^[A-Za-z]{4}$/.test(c) ? c.toUpperCase() : null);
const cleanName = (n, seat) => (typeof n === 'string' ? n.replace(/[\p{C}\p{Z}\s]+/gu, ' ').trim().slice(0, NAME_MAX).trim() : '') || `Player ${seat + 1}`;
const newPlayer = (name, seat) => ({ id: crypto.randomUUID(), token: crypto.randomUUID(), name: cleanName(name, seat), wins: 0 });

/** The category a phone asked for: one of the game's by id, or one of the player's own, cards and all. */
function chosen({ categoryId, own }) {
  const made = cleanOwn(own);
  if (made) return isPlayable(made) ? { categoryId: made.id, own: { ...made, name: made.name || 'My category' } } : null;
  return isOurs(categoryId) ? { categoryId, own: null } : null;
}

/** What one player's phone may know. */
export function viewFor({ code, v, data }, seat) {
  lend(data.own); // other rooms may have been served since this one was read
  const { game: g, phase } = data;
  const mine = (list, none) => list.map((x, i) => (i === seat ? x : none));
  return {
    code,
    v,
    id: data.id,
    you: seat,
    phase,
    deal: data.deal,
    categoryId: data.categoryId,
    own: data.own ?? null,
    players: data.players.map(({ id, name, wins }) => ({ id, name, wins })),
    again: data.again,
    left: data.left,
    game: g && {
      ...g,
      last: null,
      secrets: phase === 'over' ? g.secrets : mine(g.secrets, null),
      boards: phase === 'over' ? g.boards : mine(g.boards, { locked: [], pending: [], wrong: [] }),
      sheet: g.current === seat ? g.sheet : null,
      cards: g.boards.map((_, p) => remainingIds(g, p).length), // how many each has left
    },
  };
}

/** Deals, and skips the steps that are about handing over one phone. Players take turns to go first. */
function deal(data) {
  const setup = createInitialState({ count: SEATS, duel: 'duel', categoryId: data.categoryId, names: [...data.players.map((p) => p.name), '', ''] });
  let g = reducer(setup, { type: 'DEAL', ...dealSecrets(data.categoryId, SEATS, fair) });
  g = reducer({ ...g, starter: data.deal % SEATS, current: data.deal % SEATS, screen: 'handoff' }, { type: 'START_TURN' });
  return { ...data, phase: 'game', deal: data.deal + 1, again: [], left: null, game: g };
}

/** Puts a finished move back in the room: the next turn starts by itself, a win is counted. */
function after(data, g) {
  if (g.screen === 'handoff') return { ...data, game: reducer(g, { type: 'START_TURN' }) };
  if (g.screen !== 'over') return null;
  return { ...data, phase: 'over', game: g, players: data.players.map((p, i) => (i === g.winner ? { ...p, wins: p.wins + 1 } : p)) };
}

/** Each takes the room and the player's seat, and returns the new room, or null if it changes nothing. */
const MOVES = {
  category(data, seat, body) {
    const next = seat === 0 && data.phase === 'lobby' && chosen(body);
    return next ? { ...data, ...next } : null;
  },
  name(data, seat, { name }) {
    if (data.phase !== 'lobby') return null;
    return { ...data, players: data.players.map((p, i) => (i === seat ? { ...p, name: cleanName(name, seat) } : p)) };
  },
  deal: (data, seat) => (seat === 0 && data.phase === 'lobby' && data.players.length === SEATS ? deal(data) : null),
  /** The cards ruled out this turn, all at once: until then they are only on the player's own phone. */
  turn(data, seat, { turn, out }) {
    let g = data.game;
    if (data.phase !== 'game' || g.current !== seat || g.turn !== turn || !Array.isArray(out)) return null;
    if (g.sheet) g = reducer(g, { type: 'SHEET_CANCEL' });
    for (const id of new Set(out.slice(0, 50))) {
      if (getCategory(g.categoryId).items.some((i) => i.id === id)) g = reducer(g, { type: 'TAP_ITEM', id });
    }
    return after(data, reducer(g, { type: 'END_TURN' }));
  },
  guess(data, seat, { turn, id }) {
    let g = data.game;
    if (data.phase !== 'game' || g.current !== seat || g.turn !== turn || !remainingIds(g, seat).includes(id)) return null;
    for (const a of [{ type: 'SHEET_CANCEL' }, { type: 'SET_MODE', mode: 'guess' }, { type: 'TAP_ITEM', id }, { type: 'SHEET_CONFIRM' }]) g = reducer(g, a);
    return after(data, g);
  },
  /** Deals once everyone has asked for it. */
  rematch(data, seat, { deal: seen }) {
    const me = data.players[seat].id;
    if (data.phase !== 'over' || data.deal !== seen || data.again.includes(me)) return null;
    const again = [...data.again, me];
    return again.length === SEATS ? deal(data) : { ...data, again };
  },
  /** Back to the room, to pick something else. Anyone can; the host then picks. */
  lobby: (data) => (data.phase === 'over' ? { ...data, phase: 'lobby', game: null, again: [], left: null } : null),
  leave(data, seat) {
    return { ...data, phase: 'lobby', game: null, again: [], left: data.players[seat].name, players: data.players.filter((_, i) => i !== seat) };
  },
};

export async function handle(body, { db, notify }) {
  if (!body || typeof body !== 'object') return fail('bad');
  const { op } = body;

  if (op === 'create') {
    const pick = chosen(body);
    if (!pick) return fail('bad');
    const me = newPlayer(body.name, 0);
    const data = { id: crypto.randomUUID(), players: [me], ...pick, phase: 'lobby', deal: 0, again: [], left: null, game: null };
    for (let i = 0; i < 6; i += 1) {
      const code = newCode();
      if (await db.insert(code, data)) return { token: me.token, room: viewFor({ code, v: 1, data }, 0) };
    }
    return fail('busy');
  }

  const code = cleanCode(body.code);
  if (!code) return fail('gone');
  for (let i = 0; i < 5; i += 1) {
    const row = await db.get(code);
    if (!row) return fail('gone');
    const { v, data } = row;
    lend(data.own); // everything until the next await is about this room

    if (op === 'look') return { host: data.players[0].name, categoryId: data.categoryId, ...(data.own && { own: data.own }), full: data.players.length >= SEATS };

    let next;
    let token = body.token;
    if (op === 'join') {
      if (data.players.length >= SEATS) return fail('full');
      const me = newPlayer(body.name, data.players.length);
      token = me.token;
      next = { ...data, left: null, players: [...data.players, me] };
    } else {
      const seat = data.players.findIndex((p) => p.token === token);
      if (seat < 0) return fail('gone');
      if (op !== 'get' && !Object.hasOwn(MOVES, op)) return fail('bad');
      next = op === 'get' ? null : MOVES[op](data, seat, body);
      if (!next) return { room: viewFor({ code, v, data }, seat) }; // nothing to do: here is how things stand
    }

    if (next.players.length === 0) {
      await db.remove(code);
      return { left: true };
    }
    if (!(await db.update(code, v, next))) continue; // the other phone got in first: look again
    await notify(next.id);
    const seat = next.players.findIndex((p) => p.token === token);
    return seat < 0 ? { left: true } : { token, room: viewFor({ code, v: v + 1, data: next }, seat) };
  }
  return fail('busy');
}
