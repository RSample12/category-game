/**
 * Game engine: pure state + reducer. No React, no DOM, no randomness inside
 * the reducer (deal results are passed in), so every rule is unit-testable.
 *
 * Rules implemented (see engine.test.js):
 *  - 2 to 4 players. Everyone is dealt a different secret item from the chosen category.
 *  - Clockwise targets: each player hunts the next player in the list and answers the
 *    previous one. With two players that is simply "hunt your opponent".
 *  - Each turn: eliminate items OR guess, never both.
 *  - Eliminations made this turn ("pending") can be tapped again to undo.
 *    Ending the turn locks them for good.
 *  - Guess mode is unavailable while pending eliminations exist.
 *  - Ruling out down to one item does NOT accuse it. The player ends the turn, and the
 *    confirm prompt for that last item opens at the start of their next turn, so the
 *    other players always get a turn in between.
 *  - Wrong guess eliminates that item and passes the turn. If it was the player's last
 *    remaining item, that player is out.
 *  - Three rule sets for 3-4 players (identical with two players):
 *      'last'  (last one standing): solving your target's suspect knocks them out. You then hunt
 *              whoever they were hunting, choosing to take over the knocked-out
 *              player's board or start a fresh one. A player who runs out
 *              of suspects is out too, and their hunter takes over their target (fresh
 *              board). The last player left wins.
 *      'first' (first to solve): the first player to solve their target's suspect wins. A player
 *              who runs out of suspects is out (their turns are skipped) but still answers
 *              their hunter. If only one player is left in, they win.
 *  - Three ways to play with two players (`duel`):
 *      'duel'  the plain game above.
 *      'bo3'   best of three: the match goes to the first to win two rounds. Players take turns starting.
 *              Only the match counts as a win.
 *      'speed' one clock each for the whole game. Whoever runs out of time loses.
 *      'one'   (all against one): a round for each player, who holds the secret while the others take
 *              turns questioning them. The askers hear every answer, so they share one board and the
 *              phone stays in the middle. A turn is: ask, rule out, and then guess if you dare. A right
 *              guess scores a point and ends the round. A wrong one costs your next turn. If the askers
 *              run out of cards the holder scores. Most points wins, then fewest wrong guesses, then
 *              the win is shared.
 *  - Out players' turns are skipped. Every game, rematch included, starts with player 1.
 */
import { getCategory, DEFAULT_CATEGORY_ID } from '../data/categories.js';

export const STATE_VERSION = 3;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const RULES = ['last', 'first', 'one'];
export const DUELS = ['duel', 'bo3', 'speed'];
/** Speed duel: seconds each player has for the whole game. */
export const CLOCKS = [120, 180, 300];
/** Turn timer choices, in seconds (0 = off). */
export const TIMERS = [0, 30, 60, 90];

export const emptyBoard = () => ({ locked: [], pending: [], wrong: [] });

const padTo = (arr, n, fill) => Array.from({ length: n }, (_, i) => (arr && i < arr.length ? arr[i] : fill));
const clampCount = (n) => Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Number.isInteger(n) ? n : MIN_PLAYERS));
const ring = (n) => Array.from({ length: n }, (_, i) => (i + 1) % n);

export function createInitialState(saved = {}) {
  const count = clampCount(saved.count ?? 2);
  return {
    screen: 'setup', // setup | dealing | reveal | handoff | turn | over
    count, // players in this game (2-4)
    rules: RULES.includes(saved.rules) ? saved.rules : 'last',
    duel: DUELS.includes(saved.duel) ? saved.duel : 'duel',
    timer: TIMERS.includes(saved.timer) ? saved.timer : 0,
    clock: CLOCKS.includes(saved.clock) ? saved.clock : 180,
    names: padTo(saved.names, MAX_PLAYERS, ''),
    scores: padTo(saved.scores, MAX_PLAYERS, 0),
    last: saved.last ?? null, // the last finished game: { winner, categoryId, count, rules, duel, timer, clock, names, scores }
    categoryId: saved.categoryId ?? DEFAULT_CATEGORY_ID,
    secrets: [],
    boards: [],
    targets: [], // targets[p] = the player p is hunting
    alive: [],
    knockouts: [], // [{ by, out, how: 'cracked' | 'exhausted', turn, itemId }]
    fastest: null, // quickest finished turn this game: { p, ms }
    misses: 0, // wrong guesses this game (boards get wiped on takeovers, so counted here)
    current: 0,
    starter: Number.isInteger(saved.starter) ? saved.starter % count : 0,
    turn: 1,
    rounds: [0, 0], // best of three: rounds won in this match
    round: 0, // all against one: also the seat of whoever holds the secret
    points: [0, 0, 0, 0],
    wrongs: [0, 0, 0, 0], // all against one: wrong guesses by each player, to break a tie
    skip: [false, false, false, false], // all against one: who misses their next turn
    tied: null, // all against one: everyone who shares the win, if more than one
    used: [0, 0], // speed duel: ms each player has used, up to their last turn
    spent: 0, // ms used of this turn's clock, so a refresh carries on from the same second (speed duel: of the player's whole clock)
    revealStep: 0, // two steps per player: hide (hand over), then show
    mode: 'elim', // elim | guess
    sheet: null, // { type: 'guess' | 'last', itemId, undo? }
    justId: null, // last item eliminated this tap (drives the stamp animation)
    report: null, // what happened on the previous turn, shown at the handoff
    winner: null,
    reason: null, // 'solved' | 'exhausted'
    lastAccused: null,
    caseNo: '',
  };
}

/* ---------- selectors ---------- */

export function remainingIds(state, p) {
  const b = state.boards[p];
  return getCategory(state.categoryId)
    .items.filter((i) => !b.locked.includes(i.id) && !b.pending.includes(i.id))
    .map((i) => i.id);
}

/** Which two-player game this is, or null with 3 or 4 players. */
export const duelOf = (state) => (state.count === 2 ? state.duel : null);

/** Seconds on the clock on a turn: the player's whole game in a speed duel, one turn otherwise. 0 = none. */
export const limitOf = (state) => (duelOf(state) === 'speed' ? state.clock : state.timer);

/** Everyone questions one player, on one shared board. */
export const isAllOnOne = (state) => state.count > 2 && state.rules === 'one';

/** Whose turn it is to see their secret. */
export const revealing = (state) => (isAllOnOne(state) ? state.round : Math.floor(state.revealStep / 2));

/** A round is over but the game is not. */
export const midMatch = (state) =>
  state.screen === 'over' && (isAllOnOne(state) ? state.round < state.count - 1 : duelOf(state) === 'bo3' && Math.max(...state.rounds) < 2);

/** The player `p` is questioning. */
export const targetOf = (state, p) => state.targets[p];

/** The player who is questioning `p` (still in the game), or -1. */
export function hunterOf(state, p) {
  for (let h = 0; h < state.count; h += 1) {
    if (h !== p && state.alive[h] && state.targets[h] === p) return h;
  }
  return -1;
}

export const aliveCount = (state) => state.alive.filter(Boolean).length;

/* ---------- dealing (random, kept out of the reducer) ---------- */

export function dealSecrets(categoryId, count = 2, rng = Math.random) {
  if (typeof count === 'function') [count, rng] = [2, count]; // old (categoryId, rng) form
  const items = getCategory(categoryId).items;
  const idx = items.map((_, i) => i);
  for (let i = 0; i < count; i += 1) {
    const j = i + Math.floor(rng() * (idx.length - i)); // partial shuffle: all different
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const yr = String(new Date().getFullYear()).slice(2);
  const caseNo = `${yr}-${1000 + Math.floor(rng() * 9000)}`;
  return { secrets: idx.slice(0, count).map((i) => items[i].id), caseNo };
}

/* ---------- helpers ---------- */

/** `p`'s board changes. All against one: everyone's does, because it is the same board. */
const withBoard = (state, p, board, extra = {}) => ({
  ...state,
  ...extra,
  boards: state.boards.map((b, i) => (i === p || isAllOnOne(state) ? board : b)),
});

/**
 * Everyone's wins going into a new game. They follow the person: a name that played last time
 * brings its wins to any seat, a seat that only now got a name keeps its own, a new name starts at 0.
 */
export function carriedScores({ last, names, count }) {
  const scores = Array(MAX_PLAYERS).fill(0);
  if (!last) return scores;
  const key = (n) => (n ?? '').trim().toLowerCase();
  const before = last.names.slice(0, last.count).map(key);
  for (let p = 0; p < count; p += 1) {
    const name = key(names[p]);
    let seat = before[p] === name ? p : name ? before.indexOf(name) : -1;
    if (seat < 0 && before[p] === '') seat = p;
    if (seat >= 0) scores[p] = last.scores[seat];
  }
  return scores;
}

/** All against one: the round where `holder` has the secret. The next player along asks first. */
function startRound(state, holder) {
  return {
    ...state,
    screen: 'dealing',
    round: holder,
    boards: state.boards.map(emptyBoard),
    targets: state.targets.map(() => holder),
    current: (holder + 1) % state.count,
    skip: Array(MAX_PLAYERS).fill(false),
    spent: 0,
    turn: 1,
    revealStep: 0,
    mode: 'elim',
    sheet: null,
    justId: null,
    report: null,
    winner: null,
    reason: null,
    lastAccused: null,
  };
}

function startDeal(state, { type, secrets, caseNo }) {
  const n = state.count;
  if (!Array.isArray(secrets) || secrets.length !== n) return state;
  const dealt = {
    ...state,
    points: Array(MAX_PLAYERS).fill(0),
    wrongs: Array(MAX_PLAYERS).fill(0),
    round: 0,
    tied: null,
    rounds: type === 'NEXT_ROUND' ? state.rounds : [0, 0],
    used: [0, 0],
    spent: 0,
    screen: 'dealing',
    scores: carriedScores(state),
    secrets,
    caseNo,
    boards: Array.from({ length: n }, emptyBoard),
    targets: ring(n),
    alive: Array(n).fill(true),
    knockouts: [],
    fastest: null,
    misses: 0,
    current: state.starter % n,
    turn: 1,
    revealStep: 0,
    mode: 'elim',
    sheet: null,
    justId: null,
    report: null,
    winner: null,
    reason: null,
    lastAccused: null,
  };
  return isAllOnOne(dealt) ? startRound(dealt, 0) : dealt;
}

/** The game's quickest turn, updated with this one if it was quicker. */
function quicker(state, p, ms) {
  if (!Number.isFinite(ms) || ms <= 0) return state.fastest ?? null;
  return !state.fastest || ms < state.fastest.ms ? { p, ms: Math.round(ms) } : state.fastest;
}

/** Next player still in the game, going round the list. */
function nextAlive(state, from) {
  for (let k = 1; k <= state.count; k += 1) {
    const q = (from + k) % state.count;
    if (state.alive[q]) return q;
  }
  return from;
}

/** `state` with this turn's clock brought up to date. */
const clocked = (state, ms) => (Number.isFinite(ms) && ms > state.spent ? { ...state, spent: ms } : state);

/** All against one: the next asker. A turn missed after a wrong guess is used up on the way. */
function nextAsker(state) {
  const skip = [...state.skip];
  let q = state.current;
  do {
    do q = (q + 1) % state.count;
    while (q === state.round);
    if (!skip[q]) return { current: q, skip };
    skip[q] = false;
  } while (true); // ends: everyone's missed turn is used up after one lap
}

/** All against one: `p` scores and the round is over. After the last round, so is the game. */
function endRound(state, p, reason, itemId) {
  const points = state.points.map((n, i) => n + (i === p ? 1 : 0));
  const over = { points, winner: p, reason, lastAccused: itemId, sheet: null, justId: null, screen: 'over' };
  if (state.round < state.count - 1) return { ...state, ...over };
  const rank = (i) => points[i] * 100 - state.wrongs[i];
  const seats = ring(state.count).map((_, i) => i);
  const best = Math.max(...seats.map(rank));
  const top = seats.filter((i) => rank(i) === best);
  const scores = state.scores.map((n, i) => n + (top.includes(i) ? 1 : 0));
  return { ...state, ...over, winner: top[0], tied: top.length > 1 ? top : null, scores, last: asLast(state, top[0], scores) };
}

function passTurn(state) {
  if (isAllOnOne(state)) {
    // The phone is in the middle, so the next asker is simply up. After a wrong guess or time running
    // out there is a stop first, to see what happened.
    const straightOn = state.report.kind === 'ruled' && !state.report.timeUp;
    return { ...state, ...nextAsker(state), turn: state.turn + 1, mode: 'elim', sheet: null, justId: null, spent: 0, screen: straightOn ? 'turn' : 'handoff' };
  }
  const p = state.current;
  const used = state.used.map((ms, i) => (i === p ? state.spent : ms));
  const current = nextAlive(state, p);
  return {
    ...state,
    current,
    turn: state.turn + 1,
    used,
    mode: 'elim',
    sheet: null,
    justId: null,
    spent: duelOf(state) === 'speed' ? used[current] : 0,
    screen: 'handoff',
  };
}

/** What is kept of a finished game: who won, and the settings for a rematch. */
const asLast = ({ categoryId, count, rules, duel, timer, clock, names }, winner, scores) => ({ winner, scores, categoryId, count, rules, duel, timer, clock, names });

function finish(state, winner, reason, itemId) {
  const over = { winner, reason, lastAccused: itemId, sheet: null, justId: null, screen: 'over' };
  if (duelOf(state) === 'bo3') {
    state = { ...state, rounds: state.rounds.map((n, i) => n + (i === winner ? 1 : 0)) };
    if (state.rounds[winner] < 2) return { ...state, ...over }; // the match goes on: no win yet
  }
  const scores = [...state.scores];
  scores[winner] += 1;
  return {
    ...state,
    scores,
    last: asLast(state, winner, scores),
    ...over,
  };
}

/**
 * Take `out` out of the game. In 'last' rules (and always with two players) whoever was
 * hunting them takes over their target with a fresh board. Returns the new state and
 * who (if anyone) got a new target.
 */
function knockOut(state, out, by, how, itemId) {
  const alive = state.alive.map((a, i) => (i === out ? false : a));
  const knockouts = [...state.knockouts, { by, out, how, turn: state.turn, itemId }];
  let next = { ...state, alive, knockouts };
  let takeover = -1;
  if (state.rules === 'last' || state.count === 2) {
    const h = how === 'cracked' ? by : hunterOf(state, out);
    if (h >= 0) {
      takeover = h;
      next = withBoard(next, h, emptyBoard(), {
        targets: next.targets.map((t, i) => (i === h ? state.targets[out] : t)),
      });
    }
  }
  return { next, takeover };
}

/**
 * Online, with 3 or 4: `out` left and the others play on. Whoever questioned them takes over their target
 * with a fresh board. Not for all against one, where the room stops the game instead.
 */
function walkOut(before, out) {
  // Somebody choosing a board waits for nobody: the choice may be about to change.
  const state = before.sheet?.type === 'takeover' ? reducer(before, { type: 'TAKEOVER', keep: false }) : before;
  const alive = state.alive.map((a, i) => a && i !== out);
  const moved = state.targets.map((t, i) => i !== out && t === out);
  const next = {
    ...state,
    alive,
    knockouts: state.alive[out] ? [...state.knockouts, { by: null, out, how: 'left', turn: state.turn, itemId: null }] : state.knockouts,
    targets: state.targets.map((t, i) => (moved[i] ? state.targets[out] : t)),
    boards: state.boards.map((b, i) => (moved[i] ? emptyBoard() : b)),
    sheet: moved[state.current] ? null : state.sheet,
  };
  if (state.alive[out] && aliveCount(next) === 1) return finish(next, alive.indexOf(true), 'left', null);
  return state.current === out ? passTurn({ ...next, report: { p: out, kind: 'left' } }) : next;
}

function accuse(state, itemId) {
  const p = state.current;
  const b = state.boards[p];
  if (b.locked.includes(itemId) || b.pending.includes(itemId)) return state;
  const target = state.targets[p];

  // Any pending eliminations lock in with the accusation.
  const locked = [...b.locked, ...b.pending];

  if (itemId === state.secrets[target]) {
    const solved = withBoard(state, p, { locked, pending: [], wrong: b.wrong });
    if (isAllOnOne(state)) return endRound(solved, p, 'solved', itemId);
    if (state.rules === 'first' && state.count > 2) return finish(solved, p, 'solved', itemId);
    const { next } = knockOut(solved, target, p, 'cracked', itemId);
    if (aliveCount(next) === 1) return finish(next, p, 'solved', itemId);
    // Last one standing: the solver chooses to inherit the knocked-out player's board
    // (their rule-outs against the same target) or start fresh. The turn waits on that choice.
    if (state.rules === 'last' && state.count > 2) {
      return { ...next, lastAccused: itemId, mode: 'elim', justId: null, sheet: { type: 'takeover', out: target, itemId } };
    }
    return passTurn({
      ...next,
      lastAccused: itemId,
      report: { p, kind: 'cracked', out: target, itemId, next: next.targets[p] },
    });
  }

  const missed = withBoard(
    state,
    p,
    { locked: [...locked, itemId], pending: [], wrong: [...b.wrong, itemId] },
    { sheet: null, misses: (state.misses ?? 0) + 1 },
  );
  if (isAllOnOne(state)) {
    const mark = (list, x) => list.map((v, i) => (i === p ? x(v) : v));
    const paid = { ...missed, wrongs: mark(state.wrongs, (n) => n + 1), skip: mark(state.skip, () => true), report: { p, kind: 'accused', itemId } };
    return remainingIds(paid, p).length > 0 ? passTurn(paid) : endRound(paid, target, 'exhausted', itemId);
  }
  if (remainingIds(missed, p).length > 0) {
    return passTurn({ ...missed, report: { p, kind: 'accused', itemId } });
  }

  // Out of suspects: this player is out.
  const { next, takeover } = knockOut(missed, p, null, 'exhausted', itemId);
  if (aliveCount(next) === 1) {
    return finish(next, next.alive.indexOf(true), 'exhausted', itemId);
  }
  return passTurn({
    ...next,
    report: {
      p,
      kind: 'out',
      itemId,
      takeover,
      next: takeover >= 0 ? next.targets[takeover] : -1,
    },
  });
}

/* ---------- reducer ---------- */

export function reducer(state, action) {
  switch (action.type) {
    case 'SET_NAME': {
      const names = [...state.names];
      names[action.index] = action.value;
      return { ...state, names };
    }
    case 'SET_CATEGORY':
      return getCategory(action.id) ? { ...state, categoryId: action.id } : state;
    case 'RESET_SCORE':
      return { ...state, scores: Array(MAX_PLAYERS).fill(0), last: state.last && { ...state.last, scores: Array(MAX_PLAYERS).fill(0) } };
    case 'SET_PLAYERS': {
      if (state.screen !== 'setup') return state;
      const count = clampCount(action.count);
      // Removing a detective clears their slot so a re-added one starts blank.
      const names = state.names.map((n, i) => (i < count ? n : ''));
      const scores = state.scores.map((v, i) => (i < count ? v : 0));
      return { ...state, count, names, scores, starter: state.starter % count };
    }
    case 'SET_TIMER':
      return TIMERS.includes(action.seconds) && state.screen === 'setup'
        ? { ...state, timer: action.seconds }
        : state;
    case 'SET_CLOCK':
      return CLOCKS.includes(action.seconds) && state.screen === 'setup' ? { ...state, clock: action.seconds } : state;
    case 'SET_DUEL':
      return DUELS.includes(action.duel) && state.screen === 'setup' ? { ...state, duel: action.duel } : state;
    case 'SET_RULES':
      return RULES.includes(action.rules) && state.screen === 'setup'
        ? { ...state, rules: action.rules }
        : state;

    case 'DEAL':
      // A new game from the home screen always starts with player 1.
      return startDeal({ ...state, starter: 0 }, action);
    case 'REMATCH':
      // Same players, category and settings; player 1 goes first, like every new game.
      // From Home that means the last finished game, whatever has been picked since.
      if (state.screen === 'setup') {
        if (!state.last) return state;
        const { categoryId, count, rules, duel, timer, clock, names } = state.last;
        return startDeal({ ...state, categoryId, count, rules, duel, timer, clock, names, starter: 0 }, action);
      }
      return startDeal({ ...state, starter: 0 }, action);
    case 'NEXT_ROUND':
      if (midMatch(state) && isAllOnOne(state)) return startRound(state, state.round + 1);
      return midMatch(state) ? startDeal({ ...state, starter: 1 - state.starter }, action) : state;
    case 'DEAL_DONE':
      return state.screen === 'dealing' ? { ...state, screen: 'reveal' } : state;
    case 'NEW_CATEGORY':
      return { ...state, screen: 'setup', sheet: null };
    case 'GO_HOME': {
      // Abandon the current game. Names, scores, category and who starts next are kept.
      if (state.screen === 'setup') return state;
      const { names, scores, last, categoryId, starter, count, rules, duel, timer, clock } = state;
      return createInitialState({ names, scores, last, categoryId, starter, count, rules, duel, timer, clock });
    }

    case 'REVEAL_NEXT': {
      if (state.screen !== 'reveal') return state;
      const step = state.revealStep + 1;
      return step >= (isAllOnOne(state) ? 2 : 2 * state.count)
        ? { ...state, revealStep: step, screen: 'handoff' }
        : { ...state, revealStep: step };
    }

    case 'START_TURN': {
      if (state.screen !== 'handoff') return state;
      const rem = remainingIds(state, state.current);
      // Unlocked rule-outs mean this turn was interrupted by a refresh: the last card still waits a turn.
      const resumed = state.boards[state.current].pending.length > 0;
      return {
        ...state,
        screen: 'turn',
        mode: 'elim',
        justId: null,
        sheet:
          rem.length === 1 && !resumed && !isAllOnOne(state) ? { type: 'last', itemId: rem[0], undo: null } : null,
      };
    }

    case 'CLOCK':
      return state.screen === 'turn' && state.sheet?.type !== 'takeover' && action.ms > state.spent ? { ...state, spent: action.ms } : state;

    case 'SET_MODE': {
      if (state.screen !== 'turn' || state.sheet) return state;
      if (action.mode === 'guess' && !isAllOnOne(state) && state.boards[state.current].pending.length > 0) {
        return state; // finish the turn first
      }
      return { ...state, mode: action.mode, justId: null };
    }

    case 'TAP_ITEM': {
      if (state.screen !== 'turn' || state.sheet) return state;
      const p = state.current;
      const b = state.boards[p];
      const id = action.id;
      if (b.locked.includes(id)) return state;

      if (state.mode === 'guess') {
        if (b.pending.includes(id)) return state;
        return { ...state, sheet: { type: 'guess', itemId: id }, justId: null };
      }
      if (b.pending.includes(id)) {
        return withBoard(
          state,
          p,
          { ...b, pending: b.pending.filter((x) => x !== id) },
          { justId: null },
        );
      }
      const next = withBoard(
        state,
        p,
        { ...b, pending: [...b.pending, id] },
        { justId: id },
      );
      if (remainingIds(next, p).length === 0) return state; // never allow an empty board
      return next; // one item left is fine: accusing it has to wait for the next turn
    }

    case 'SHEET_CANCEL': {
      const { sheet } = state;
      if (!sheet || sheet.type === 'takeover') return state;
      if (sheet.type === 'last' && sheet.undo) {
        const p = state.current;
        const b = state.boards[p];
        return withBoard(
          state,
          p,
          { ...b, pending: b.pending.filter((x) => x !== sheet.undo) },
          { sheet: null, justId: null },
        );
      }
      return { ...state, sheet: null, justId: null };
    }

    case 'SHEET_CONFIRM':
      return state.sheet && state.sheet.type !== 'takeover' ? accuse(clocked(state, action.ms), state.sheet.itemId) : state;

    case 'LEAVE':
      return state.count > 2 && !isAllOnOne(state) && ['turn', 'handoff'].includes(state.screen) ? walkOut(state, action.p) : state;

    case 'TAKEOVER': {
      // After a knockout: keep the knocked-out player's board, or start fresh.
      const { sheet } = state;
      if (state.screen !== 'turn' || sheet?.type !== 'takeover') return state;
      const p = state.current;
      const theirs = state.boards[sheet.out];
      const board = action.keep
        ? { locked: [...theirs.locked, ...theirs.pending], pending: [], wrong: [...theirs.wrong] }
        : emptyBoard();
      return passTurn(
        withBoard(state, p, board, {
          report: { p, kind: 'cracked', out: sheet.out, itemId: sheet.itemId, next: state.targets[p], took: !!action.keep },
        }),
      );
    }

    case 'END_TURN':
    case 'TIME_UP': {
      // TIME_UP ends the turn even with a guess prompt open (the prompt closes without guessing).
      const timeUp = action.type === 'TIME_UP';
      if (state.screen !== 'turn' || (state.sheet && !timeUp) || state.sheet?.type === 'takeover') return state;
      const p = state.current;
      const speed = duelOf(state) === 'speed';
      if (speed && timeUp) return finish(state, 1 - p, 'time', null);
      const b = state.boards[p];
      const ms = action.ms - (speed ? state.used[p] : 0);
      // A "last card" prompt may have staged an undo; time-up keeps what is on the board.
      const next = withBoard(
        clocked(state, action.ms),
        p,
        { ...b, locked: [...b.locked, ...b.pending], pending: [] },
        { report: { p, kind: 'ruled', count: b.pending.length, ...(timeUp && { timeUp }) }, fastest: quicker(state, p, ms) },
      );
      return passTurn(next);
    }

    default:
      return state;
  }
}

/* ---------- persistence / resume ---------- */

const GAME_SCREENS = ['dealing', 'reveal', 'handoff', 'turn', 'over'];

export function serialize(state) {
  return JSON.stringify({ v: STATE_VERSION, state });
}

/** The saved last game, or null if any part of it can't be used. */
function checkLast(l) {
  const ok =
    l &&
    getCategory(l.categoryId) &&
    [2, 3, 4].includes(l.count) &&
    Number.isInteger(l.winner) &&
    l.winner >= 0 &&
    l.winner < l.count &&
    RULES.includes(l.rules) &&
    TIMERS.includes(l.timer) &&
    DUELS.includes(l.duel ?? 'duel') &&
    CLOCKS.includes(l.clock ?? 180) &&
    Array.isArray(l.names) &&
    l.names.length === MAX_PLAYERS &&
    l.names.every((n) => typeof n === 'string') &&
    Array.isArray(l.scores) &&
    l.scores.length === MAX_PLAYERS &&
    l.scores.every((n) => Number.isInteger(n) && n >= 0);
  return ok ? { duel: 'duel', clock: 180, ...l } : null; // saved before there were duels to pick
}

/** Saved games from the two-player-only version (v2) become two-player v3 games. */
function migrate(data) {
  if (data && data.v === 2 && data.state) {
    const s = data.state;
    return {
      ...s,
      count: 2,
      rules: 'last',
      names: padTo(s.names, MAX_PLAYERS, ''),
      scores: padTo(s.scores, MAX_PLAYERS, 0),
      targets: [1, 0],
      alive: [true, true],
      knockouts: [],
    };
  }
  return data && data.v === STATE_VERSION ? data.state : null;
}

/**
 * Restore a saved game safely. A refresh must never reveal a secret to the
 * wrong player, so any screen that could be showing one is rolled back to its
 * hidden form.
 */
export function restoreState(raw) {
  const fresh = (keep = {}) => createInitialState(keep);
  try {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const s = migrate(data);
    if (!s) return fresh();

    const count = Number.isInteger(s.count) && s.count >= MIN_PLAYERS && s.count <= MAX_PLAYERS ? s.count : null;
    const names =
      Array.isArray(s.names) && s.names.length === MAX_PLAYERS ? s.names.map(String) : undefined;
    const scores =
      Array.isArray(s.scores) && s.scores.length === MAX_PLAYERS && s.scores.every(Number.isFinite)
        ? s.scores
        : undefined;
    const cat = getCategory(s.categoryId);
    const keep = {
      names,
      scores,
      last: checkLast(s.last),
      categoryId: cat?.id,
      count: count ?? 2,
      rules: s.rules,
      duel: s.duel,
      timer: s.timer,
      clock: s.clock,
      starter: Number.isInteger(s.starter) ? s.starter : 0,
    };

    if (!cat || !count) return fresh(keep);
    if (!GAME_SCREENS.includes(s.screen)) return fresh(keep);

    const ids = new Set(cat.items.map((i) => i.id));
    const okBoards =
      Array.isArray(s.boards) &&
      s.boards.length === count &&
      s.boards.every(
        (b) =>
          b &&
          Array.isArray(b.locked) &&
          Array.isArray(b.pending) &&
          Array.isArray(b.wrong) &&
          [...b.locked, ...b.pending, ...b.wrong].every((id) => ids.has(id)),
      );
    const okSecrets =
      Array.isArray(s.secrets) && s.secrets.length === count && s.secrets.every((id) => ids.has(id));
    const okRing =
      Array.isArray(s.targets) &&
      s.targets.length === count &&
      s.targets.every((t) => Number.isInteger(t) && t >= 0 && t < count) &&
      Array.isArray(s.alive) &&
      s.alive.length === count &&
      s.alive.some(Boolean) &&
      Array.isArray(s.knockouts) &&
      Number.isInteger(s.current) &&
      s.current >= 0 &&
      s.current < count;
    if (!okBoards || !okSecrets || !okRing) return fresh(keep);

    const base = s.screen === 'turn' && s.sheet?.type === 'takeover' ? reducer({ ...createInitialState(keep), ...s }, { type: 'TAKEOVER', keep: false }) : s;
    let next = { ...createInitialState(keep), ...base, last: keep.last, sheet: null, justId: null };
    next.timer = TIMERS.includes(s.timer) ? s.timer : 0;
    next.duel = DUELS.includes(s.duel) ? s.duel : 'duel';
    next.clock = CLOCKS.includes(s.clock) ? s.clock : 180;
    const pair = (list, ok, none) => (Array.isArray(list) && list.length === 2 && list.every(ok) ? list : [none, none]);
    const used = (ms) => Number.isFinite(ms) && ms >= 0 && ms < next.clock * 1000;
    next.rounds = pair(s.rounds, (n) => [0, 1, 2].includes(n), 0);
    next.used = pair(s.used, used, 0);
    const four = (list, ok, none) => (Array.isArray(list) && list.length === MAX_PLAYERS && list.every(ok) ? list : Array(MAX_PLAYERS).fill(none));
    const whole = (n) => Number.isInteger(n) && n >= 0;
    next.points = four(s.points, whole, 0);
    next.wrongs = four(s.wrongs, whole, 0);
    next.skip = four(s.skip, (x) => typeof x === 'boolean', false);
    next.tied = Array.isArray(s.tied) && s.tied.every((p) => whole(p) && p < count) ? s.tied : null;
    next.round = whole(s.round) && s.round < count ? s.round : 0;
    if (isAllOnOne(next) && !next.targets.every((t) => t === next.round)) return fresh(keep);
    next.spent = Number.isFinite(next.spent) && next.spent > 0 && next.spent < limitOf(next) * 1000 ? next.spent : 0;
    const f = s.fastest;
    next.misses = Number.isInteger(s.misses) && s.misses >= 0 ? s.misses : 0;
    next.fastest = f && Number.isInteger(f.p) && f.p < count && Number.isFinite(f.ms) && f.ms > 0 ? f : null;
    if (next.screen === 'dealing') next.screen = 'reveal';
    if (next.screen === 'reveal' && next.revealStep % 2 === 1) next.revealStep -= 1;
    if (next.screen === 'turn') {
      next = { ...next, screen: 'handoff', mode: 'elim' };
    }
    return next;
  } catch {
    return fresh();
  }
}
