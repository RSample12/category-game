/**
 * Rooms: 2 to 4 phones, one game. This runs on the server and is the only thing that ever sees every
 * secret. A phone sends one request per move and gets back its own view of the room (`viewFor`),
 * which never holds another player's card until the game (or the round) is over.
 *
 * The rules are the game's own (src/game/engine.js). Nothing here knows about Supabase:
 *   db      get(code) -> { v, data } | null, insert(code, data) -> bool, update(code, v, data) -> bool, remove(code)
 *   notify  told a room's id whenever it changes, so the other phones can ask for their view
 *   now     the time in ms. The clock of a turn is kept here, not on the phones
 * A move is checked against the turn it was made on, so a request sent twice counts once.
 *
 * Phones from before there were modes don't send `kit`. Their rooms stay a plain duel for two, and they
 * can't get into the newer ones.
 */
import { createInitialState, dealSecrets, emptyBoard, isAllOnOne, limitOf, midMatch, reducer, remainingIds } from '../src/game/engine.js';
import { getCategory, isOurs, lend } from '../src/data/categories.js';
import { cleanOwn, isPlayable } from '../src/data/own.js';

export const SEATS = 4;
const LATE = 3000; // ms a move may arrive after its clock ran out
const READING = 25000; // the first clock starts when that player has put their secret away, or after this long
const CHOOSING = 30000; // to pick a board after a knockout, when there's a clock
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

const here = (data) => data.players.filter((p) => !p.gone);
/** The mode and the clock. A room is for whoever is in it: with two it's `duel` that counts, with more it's `rules`. */
const setupOf = ({ duel, rules, timer, clock }) => ({ duel, rules, timer, clock });
const seatsOf = (data) => data.seats ?? 2;

/** Ms used of this turn's clock (in a speed duel: of the player's whole clock). */
const spentOf = ({ game: g, began, dealt }, now) => g.spent + (began ? now - began : dealt ? Math.max(0, now - dealt - READING) : 0);

/** What one player's phone may know. */
export function viewFor({ code, v, data }, seat, now = Date.now()) {
  lend(data.own); // other rooms may have been served since this one was read
  const { game: g, phase } = data;
  const over = phase === 'over';
  const one = g && isAllOnOne(g);
  // All against one: only the round's secret is in play, and the askers' board is everybody's.
  const secret = (p) => (one ? p === g.round && (over || p === seat) : over || p === seat) || (over && !midMatch(g));
  const choosing = g?.sheet?.type === 'takeover' && g.current === seat ? g.sheet.out : -1;
  return {
    code,
    v,
    id: data.id,
    you: seat,
    phase,
    deal: data.deal,
    seats: seatsOf(data),
    setup: setupOf(createInitialState(data.setup)),
    categoryId: data.categoryId,
    own: data.own ?? null,
    players: data.players.map(({ id, name, wins, gone }) => ({ id, name, wins, ...(gone && { gone }) })),
    again: data.again,
    left: data.left,
    game: g && {
      ...g,
      last: null,
      secrets: g.secrets.map((x, p) => (secret(p) ? x : null)),
      boards: g.boards.map((b, p) => (over || one || p === seat || p === choosing ? b : emptyBoard())),
      sheet: g.current === seat ? g.sheet : g.sheet?.type === 'takeover' ? { type: 'takeover', out: g.sheet.out, itemId: g.sheet.itemId } : null,
      cards: g.boards.map((_, p) => remainingIds(g, p).length), // how many each has left
      ...(!over && { spent: Math.round(spentOf(data, now)), running: !!data.began || now - data.dealt > READING }),
    },
  };
}

/** Puts a dealt game in the room, skipping the steps that are about handing over one phone. */
const start = (data, g, now) => ({
  ...data,
  phase: 'game',
  deal: data.deal + 1,
  again: [],
  left: null,
  dealt: now,
  began: 0,
  game: reducer({ ...g, screen: 'handoff' }, { type: 'START_TURN' }),
});

/** Deals a new game to everyone here. Players take turns to go first. */
function deal(data, now) {
  const count = data.players.length;
  const games = data.games ?? data.deal;
  const setup = createInitialState({ ...data.setup, count, categoryId: data.categoryId, names: data.players.map((p) => p.name) });
  const g = reducer(setup, { type: 'DEAL', ...dealSecrets(data.categoryId, count, fair) });
  const first = isAllOnOne(g) ? g.current : games % count;
  return start({ ...data, games: games + 1 }, { ...g, starter: first, current: first }, now);
}

/** Puts a finished move back in the room: the next turn starts by itself, a win is counted. */
function after(data, g, now) {
  if (g === data.game) return null;
  if (g.screen === 'handoff') g = reducer(g, { type: 'START_TURN' });
  if (g.screen === 'turn') {
    const fresh = g.turn !== data.game.turn || g.sheet?.type === 'takeover';
    return { ...data, game: g, began: fresh ? now : data.began };
  }
  if (g.screen !== 'over') return null;
  const won = (i) => !midMatch(g) && (g.tied ? g.tied.includes(i) : i === g.winner);
  return { ...data, phase: 'over', game: g, players: data.players.map((p, i) => (won(i) ? { ...p, wins: p.wins + 1 } : p)) };
}

const toLobby = (data) => ({ ...data, phase: 'lobby', game: null, again: [], left: null, players: here(data) });

/** `seat` is out of the room. With 3 or 4 the others play on, if the game can do without them. */
function without(data, seat, now) {
  const { name } = data.players[seat];
  const next = { ...data, again: [], left: name, players: data.players.map((p, i) => (i === seat ? { ...p, token: null, gone: true } : p)) };
  const g = data.game;
  if (!g || here(next).length < 2 || (isAllOnOne(g) && (data.phase === 'game' || midMatch(g)))) return { ...toLobby(next), left: name };
  return data.phase === 'over' ? next : (after(next, reducer(g, { type: 'LEAVE', p: seat }), now) ?? next);
}

/** The game, if this is `seat`'s turn and the one the phone meant. */
function turnOf(data, seat, { turn, target }) {
  const g = data.game;
  if (data.phase !== 'game' || g.current !== seat || g.turn !== turn) return null;
  return target === undefined || g.targets[seat] === target ? g : null; // who they question may have changed: somebody left
}

const isUp = (data, now, late) => limitOf(data.game) > 0 && spentOf(data, now) >= limitOf(data.game) * 1000 + late;

/** Rules out cards on this turn. */
function stamp(g, out) {
  if (g.sheet) g = reducer(g, { type: 'SHEET_CANCEL' });
  for (const id of new Set(out.slice(0, 50))) {
    if (getCategory(g.categoryId).items.some((i) => i.id === id)) g = reducer(g, { type: 'TAP_ITEM', id });
  }
  return g;
}

/** Each takes the room, the player's seat, what was sent and the time, and returns the new room, or null if it changes nothing. */
const MOVES = {
  category(data, seat, body) {
    const next = seat === 0 && data.phase === 'lobby' && chosen(body);
    return next ? { ...data, ...next } : null;
  },
  /** The mode or the clock. Anything that isn't one is left as it was. */
  setup(data, seat, body) {
    if (seat !== 0 || data.phase !== 'lobby' || seatsOf(data) === 2) return null;
    let s = createInitialState(data.setup);
    for (const a of [{ type: 'SET_DUEL', duel: body.duel }, { type: 'SET_RULES', rules: body.rules }, { type: 'SET_TIMER', seconds: body.timer }, { type: 'SET_CLOCK', seconds: body.clock }]) s = reducer(s, a);
    return { ...data, setup: setupOf(s) };
  },
  name(data, seat, { name }) {
    if (data.phase !== 'lobby') return null;
    return { ...data, players: data.players.map((p, i) => (i === seat ? { ...p, name: cleanName(name, seat) } : p)) };
  },
  deal: (data, seat, _, now) => (seat === 0 && data.phase === 'lobby' && data.players.length > 1 ? deal(data, now) : null),
  /** The first player has put their secret away: their clock starts. */
  ready: (data, seat, { deal: seen }, now) => (data.phase === 'game' && data.deal === seen && data.game.current === seat && !data.began && data.dealt ? { ...data, began: now } : null),
  /** The cards ruled out this turn, all at once: until then they are only on the player's own phone. */
  turn(data, seat, body, now) {
    const g = turnOf(data, seat, body);
    if (!g || !Array.isArray(body.out)) return null;
    const late = isUp(data, now, body.timeUp ? -LATE : LATE);
    return after(data, reducer(stamp(g, body.out), { type: late ? 'TIME_UP' : 'END_TURN', ms: spentOf(data, now) }), now);
  },
  /** All against one: cards can be ruled out (`out`) before a guess in the same turn. */
  guess(data, seat, body, now) {
    let g = turnOf(data, seat, body);
    if (!g || g.sheet?.type === 'takeover') return null;
    if (isAllOnOne(g) && Array.isArray(body.out)) g = stamp(g, body.out);
    if (!remainingIds(g, seat).includes(body.id)) return null;
    const ms = spentOf(data, now);
    if (isUp(data, now, LATE)) return after(data, reducer(g, { type: 'TIME_UP', ms }), now);
    for (const a of [{ type: 'SHEET_CANCEL' }, { type: 'SET_MODE', mode: 'guess' }, { type: 'TAP_ITEM', id: body.id }, { type: 'SHEET_CONFIRM', ms }]) g = reducer(g, a);
    return after(data, g, now);
  },
  /** Last one standing, after a knockout: keep that player's board, or start fresh. */
  board(data, seat, body, now) {
    const g = turnOf(data, seat, body);
    return g?.sheet?.type === 'takeover' ? after(data, reducer(g, { type: 'TAKEOVER', keep: !!body.keep }), now) : null;
  },
  /** Any phone may say a clock has run out: the one whose turn it is could be locked or gone. */
  time(data, seat, { turn }, now) {
    const g = data.game;
    if (data.phase !== 'game' || g.turn !== turn || !limitOf(g)) return null;
    if (g.sheet?.type === 'takeover') return now - data.began > CHOOSING ? after(data, reducer(g, { type: 'TAKEOVER', keep: true }), now) : null;
    return isUp(data, now, LATE) ? after(data, reducer(g, { type: 'TIME_UP', ms: spentOf(data, now) }), now) : null;
  },
  /** Deals once everyone has asked for it: the next round, or a new game. */
  rematch(data, seat, { deal: seen }, now) {
    const me = data.players[seat].id;
    if (data.phase !== 'over' || data.deal !== seen || data.again.includes(me) || data.players.some((p) => p.gone)) return null;
    const again = [...data.again, me];
    if (again.length < data.players.length) return { ...data, again };
    if (!midMatch(data.game)) return deal(data, now);
    return start(data, reducer(data.game, { type: 'NEXT_ROUND', ...dealSecrets(data.categoryId, data.game.count, fair) }), now);
  },
  /** Back to the room, to pick something else. Anyone can; the host then picks. */
  lobby: (data) => (data.phase === 'over' ? toLobby(data) : null),
  leave: (data, seat, _, now) => without(data, seat, now),
  /** Somebody whose phone is away can be taken out: by the host in the room, by anyone during a game that can go on. */
  out(data, seat, { id }, now) {
    const who = data.players.findIndex((p) => p.id === id && !p.gone);
    const can = who >= 0 && who !== seat && (data.phase === 'lobby' ? seat === 0 : here(data).length > 2);
    return can ? { ...without(data, who, now), out: [...(data.out ?? []), data.players[who].token].slice(-8) } : null;
  },
};

export async function handle(body, { db, notify, now = Date.now }) {
  if (!body || typeof body !== 'object') return fail('bad');
  const { op } = body;
  const modern = body.kit === 2;

  if (op === 'create') {
    const pick = chosen(body);
    if (!pick) return fail('bad');
    const me = newPlayer(body.name, 0);
    const data = { id: crypto.randomUUID(), players: [me], ...pick, phase: 'lobby', deal: 0, games: 0, again: [], left: null, game: null, seats: modern ? SEATS : 2, setup: {} };
    for (let i = 0; i < 6; i += 1) {
      const code = newCode();
      if (await db.insert(code, data)) return { token: me.token, room: viewFor({ code, v: 1, data }, 0, now()) };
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
    const full = here(data).length >= seatsOf(data);
    const playing = !full && data.phase !== 'lobby';

    if ((op === 'look' || op === 'join') && seatsOf(data) > 2 && !modern) return fail('busy');
    if (op === 'look') return { host: here(data)[0].name, categoryId: data.categoryId, ...(data.own && { own: data.own }), full, ...(playing && { playing }) };

    let next;
    let token = body.token;
    if (op === 'join') {
      if (full || playing) return fail(full ? 'full' : 'playing');
      const me = newPlayer(body.name, data.players.length);
      token = me.token;
      next = { ...data, left: null, players: [...data.players, me] };
    } else {
      const seat = typeof token === 'string' ? data.players.findIndex((p) => p.token === token) : -1;
      if (seat < 0) return fail(data.out?.includes(token) ? 'out' : 'gone');
      if (op !== 'get' && !Object.hasOwn(MOVES, op)) return fail('bad');
      next = op === 'get' ? null : MOVES[op](data, seat, body, now());
      if (!next) return { room: viewFor({ code, v, data }, seat, now()) }; // nothing to do: here is how things stand
    }

    if (here(next).length === 0) {
      await db.remove(code);
      return { left: true };
    }
    if (!(await db.update(code, v, next))) continue; // another phone got in first: look again
    await notify(next.id);
    const seat = next.players.findIndex((p) => p.token === token);
    return seat < 0 ? { left: true } : { token, room: viewFor({ code, v: v + 1, data: next }, seat, now()) };
  }
  return fail('busy');
}
