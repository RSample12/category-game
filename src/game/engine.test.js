import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState, reducer, remainingIds, dealSecrets, restoreState, serialize, hunterOf, aliveCount,
  carriedScores, midMatch,
} from './engine.js';
import { getCategory } from '../data/categories.js';

const ITEMS = getCategory('dogs').items.map((i) => i.id);
const run = (state, ...actions) => actions.reduce(reducer, state);

/** P0 holds ITEMS[0], P1 holds ITEMS[1]. Returns state at P0's first turn. */
function startedGame() {
  let s = createInitialState();
  s = run(s, { type: 'DEAL', secrets: [ITEMS[0], ITEMS[1]], caseNo: '26-1234' }, { type: 'DEAL_DONE' });
  s = run(s, ...Array(4).fill({ type: 'REVEAL_NEXT' }));
  assert.equal(s.screen, 'handoff');
  return run(s, { type: 'START_TURN' });
}
const tap = (...ids) => ids.map((id) => ({ type: 'TAP_ITEM', id }));

test('dealSecrets: two different items from the category, every time', () => {
  for (let i = 0; i < 500; i++) {
    const { secrets } = dealSecrets('dogs');
    assert.notEqual(secrets[0], secrets[1]);
    assert.ok(secrets.every((id) => ITEMS.includes(id)));
  }
});

test('deal flow: setup → dealing → reveal → handoff → turn, P0 starts', () => {
  const s = startedGame();
  assert.equal(s.screen, 'turn');
  assert.equal(s.current, 0);
  assert.equal(s.turn, 1);
});

test('eliminate, then tap again to undo (same turn)', () => {
  let s = run(startedGame(), ...tap(ITEMS[3]));
  assert.deepEqual(s.boards[0].pending, [ITEMS[3]]);
  assert.equal(remainingIds(s, 0).length, ITEMS.length - 1);
  s = run(s, ...tap(ITEMS[3]));
  assert.deepEqual(s.boards[0].pending, []);
  assert.equal(remainingIds(s, 0).length, ITEMS.length);
});

test('ending the turn locks eliminations permanently', () => {
  let s = run(startedGame(), ...tap(ITEMS[3], ITEMS[4]), { type: 'END_TURN' });
  assert.deepEqual(s.boards[0].locked, [ITEMS[3], ITEMS[4]]);
  assert.equal(s.screen, 'handoff');
  assert.equal(s.current, 1);
  assert.deepEqual(s.report, { p: 0, kind: 'ruled', count: 2 });
  // P1 plays, then it's P0 again: locked items cannot be tapped back.
  s = run(s, { type: 'START_TURN' }, { type: 'END_TURN' }, { type: 'START_TURN' });
  assert.equal(s.current, 0);
  s = run(s, ...tap(ITEMS[3]));
  assert.deepEqual(s.boards[0].pending, []);
  assert.deepEqual(s.boards[0].locked, [ITEMS[3], ITEMS[4]]);
});

test('guess mode is blocked while fresh eliminations are pending', () => {
  let s = run(startedGame(), ...tap(ITEMS[3]), { type: 'SET_MODE', mode: 'guess' });
  assert.equal(s.mode, 'elim');
  // Undo the elimination and guess mode becomes available.
  s = run(s, ...tap(ITEMS[3]), { type: 'SET_MODE', mode: 'guess' });
  assert.equal(s.mode, 'guess');
});

test('a correct guess wins immediately and scores a point', () => {
  let s = run(startedGame(), { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[1]));
  assert.equal(s.sheet.type, 'guess');
  s = run(s, { type: 'SHEET_CONFIRM' });
  assert.equal(s.screen, 'over');
  assert.equal(s.winner, 0);
  assert.equal(s.reason, 'solved');
  assert.deepEqual(s.scores.slice(0, 2), [1, 0]);
});

test('a wrong guess eliminates the item on your board and passes the turn', () => {
  let s = run(startedGame(), { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[7]), { type: 'SHEET_CONFIRM' });
  assert.equal(s.screen, 'handoff');
  assert.equal(s.current, 1);
  assert.ok(s.boards[0].locked.includes(ITEMS[7]));
  assert.ok(s.boards[0].wrong.includes(ITEMS[7]));
  assert.deepEqual(s.boards[1].locked, []); // opponent board untouched
  assert.deepEqual(s.report, { p: 0, kind: 'accused', itemId: ITEMS[7] });
});

test('cancelling a guess changes nothing', () => {
  const before = run(startedGame(), { type: 'SET_MODE', mode: 'guess' });
  const s = run(before, ...tap(ITEMS[7]), { type: 'SHEET_CANCEL' });
  assert.equal(s.sheet, null);
  assert.deepEqual(s.boards, before.boards);
});

// P0 rules out everything but `keep`, ends the turn, P1 passes, and P0 starts their next turn.
const toNextTurnWithOneLeft = (keep) => {
  const all = ITEMS.filter((id) => id !== keep);
  return run(
    startedGame(),
    ...tap(...all),
    { type: 'END_TURN' },
    { type: 'START_TURN' },
    { type: 'END_TURN' },
    { type: 'START_TURN' },
  );
};

test('eliminating down to one item does NOT accuse it on the same turn', () => {
  const all = ITEMS.filter((id) => id !== ITEMS[5]);
  const s = run(startedGame(), ...tap(...all));
  assert.equal(s.sheet, null);
  assert.equal(s.screen, 'turn');
  assert.equal(s.winner, null);
  assert.equal(remainingIds(s, 0).length, 1);
  // Guessing stays locked until the turn ends.
  assert.equal(run(s, { type: 'SET_MODE', mode: 'guess' }).mode, 'elim');
});

test('the player cannot rule out their very last item', () => {
  const s = run(startedGame(), ...tap(...ITEMS));
  assert.equal(remainingIds(s, 0).length, 1);
});

test('after ending the turn, the opponent plays, then the last-item prompt opens', () => {
  const s = toNextTurnWithOneLeft(ITEMS[5]);
  assert.equal(s.current, 0);
  assert.deepEqual(s.sheet, { type: 'last', itemId: ITEMS[5], undo: null });
});

test('last item that IS the opponent secret: confirm wins on the next turn', () => {
  const s = run(toNextTurnWithOneLeft(ITEMS[1]), { type: 'SHEET_CONFIRM' }); // P1 secret is ITEMS[1]
  assert.equal(s.winner, 0);
  assert.equal(s.reason, 'solved');
});

test('wrong guess on your LAST item: opponent wins by default', () => {
  const s = run(toNextTurnWithOneLeft(ITEMS[5]), { type: 'SHEET_CONFIRM' }); // not P1 secret
  assert.equal(s.screen, 'over');
  assert.equal(s.winner, 1);
  assert.equal(s.reason, 'exhausted');
  assert.deepEqual(s.scores.slice(0, 2), [0, 1]);
});

test('a player who starts a turn with one item left gets the prompt immediately', () => {
  const all = ITEMS.filter((id) => id !== ITEMS[5]);
  // Wrong guesses over several turns whittle P0 down; simulate via locked state.
  let s = startedGame();
  s = { ...s, boards: [{ locked: all, pending: [], wrong: [] }, s.boards[1]], screen: 'handoff' };
  s = run(s, { type: 'START_TURN' });
  assert.equal(s.sheet.itemId, ITEMS[5]);
});

test('rematch: new deal, same category, scores kept, player 1 starts', () => {
  let s = run(startedGame(), { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[1]), { type: 'SHEET_CONFIRM' });
  s = run(s, { type: 'REMATCH', secrets: [ITEMS[2], ITEMS[3]], caseNo: 'x' });
  assert.equal(s.screen, 'dealing');
  assert.equal(s.categoryId, 'dogs');
  assert.deepEqual(s.scores.slice(0, 2), [1, 0]);
  assert.equal(s.current, 0);
  assert.deepEqual(s.secrets, [ITEMS[2], ITEMS[3]]);
  // A new game from the home screen starts with player 1 again.
  s = run(s, { type: 'NEW_CATEGORY' }, { type: 'DEAL', secrets: [ITEMS[4], ITEMS[5]], caseNo: 'y' });
  assert.equal(s.starter, 0);
  assert.equal(s.current, 0);
  assert.deepEqual(s.boards.map((b) => b.locked.length + b.pending.length), [0, 0]);
});

test('new category keeps the score; invalid category ids are ignored', () => {
  let s = run(startedGame(), { type: 'NEW_CATEGORY' });
  assert.equal(s.screen, 'setup');
  s = run(s, { type: 'SET_CATEGORY', id: 'nope' });
  assert.equal(s.categoryId, 'dogs');
  s = run(s, { type: 'SET_CATEGORY', id: 'pokemon' });
  assert.equal(s.categoryId, 'pokemon');
});

test('restore: a refresh never leaves a secret on screen', () => {
  const mid = run(startedGame(), ...tap(ITEMS[3]));
  const turn = restoreState(serialize(mid));
  assert.equal(turn.screen, 'handoff'); // hidden until the player taps start
  assert.deepEqual(turn.boards[0].pending, [ITEMS[3]]);

  const dealt = run(createInitialState(), { type: 'DEAL', secrets: [ITEMS[0], ITEMS[1]], caseNo: 'x' }, { type: 'DEAL_DONE' });
  const showing = { ...dealt, revealStep: 3 };
  assert.equal(restoreState(serialize(showing)).revealStep, 2);
});

test('restore: a refresh does not skip the wait before guessing the last card', () => {
  const only = ITEMS[1];
  const mid = run(startedGame(), ...ITEMS.filter((id) => id !== only).flatMap((id) => tap(id)));
  let s = run(restoreState(serialize(mid)), { type: 'START_TURN' });
  assert.equal(s.current, 0);
  assert.equal(s.sheet, null); // no early prompt
  assert.equal(run(s, { type: 'SET_MODE', mode: 'guess' }).mode, 'elim');
  s = run(s, { type: 'END_TURN' }, { type: 'START_TURN' }, { type: 'END_TURN' }, { type: 'START_TURN' });
  assert.equal(s.sheet.type, 'last');
});

test('restore: bad or foreign data falls back to a fresh game', () => {
  assert.equal(restoreState('not json').screen, 'setup');
  assert.equal(restoreState(JSON.stringify({ v: 1, state: {} })).screen, 'setup');
  const corrupt = { ...startedGame(), secrets: ['dogs-ghost', 'dogs-nobody'] };
  assert.equal(restoreState(serialize(corrupt)).screen, 'setup');
});

const LAST = { winner: 0, categoryId: 'dogs', count: 2, rules: 'last', duel: 'duel', timer: 30, clock: 180, names: ['Ann', 'Bo', '', ''], scores: [2, 1, 0, 0] };

test('wins follow the name, not the seat', () => {
  const carried = (names, count = 2, last = LAST) => carriedScores({ last, names: [...names, '', '', ''].slice(0, 4), count });
  assert.deepEqual(carried(['Ann', 'Bo']), [2, 1, 0, 0]);
  assert.deepEqual(carried(['bo ', 'Ann']), [1, 2, 0, 0]); // swapped seats
  assert.deepEqual(carried(['Ann', 'Cy', 'Bo'], 3), [2, 0, 1, 0]); // someone new sits down
  assert.deepEqual(carried(['Ann', 'Bo'], 2, { ...LAST, names: ['', '', '', ''] }), [2, 1, 0, 0]); // named after playing
  assert.deepEqual(carriedScores({ last: null, names: ['', '', '', ''], count: 2 }), [0, 0, 0, 0]);
});

test('a rematch from Home replays the last finished game, whatever is picked now', () => {
  let s = createInitialState({ last: LAST, count: 3, names: ['Zed', '', '', ''], categoryId: 'pokemon' });
  s = reducer(s, { type: 'REMATCH', ...dealSecrets('dogs', 2) });
  assert.deepEqual([s.screen, s.categoryId, s.count, s.timer, s.names[0]], ['dealing', 'dogs', 2, 30, 'Ann']);
  assert.deepEqual(s.scores, [2, 1, 0, 0]);
  const none = createInitialState();
  assert.equal(reducer(none, { type: 'REMATCH', ...dealSecrets('dogs', 2) }), none);
});

test('the last game survives a refresh, holds no secrets, and bad data is dropped', () => {
  assert.deepEqual(restoreState(serialize(createInitialState({ last: LAST }))).last, LAST);
  for (const bad of [{ winner: 5 }, { categoryId: 'nope' }, { names: null }, { scores: [1] }]) {
    assert.equal(restoreState(serialize(createInitialState({ last: { ...LAST, ...bad } }))).last, null);
  }
  const reset = reducer(createInitialState({ last: LAST }), { type: 'RESET_SCORE' });
  assert.deepEqual(reset.last, { ...LAST, scores: [0, 0, 0, 0] });
});

test('GO_HOME mid-game: back to setup, game wiped, names/scores/category kept', () => {
  let s = createInitialState({ names: ['Ann', 'Bo'], scores: [2, 1], last: LAST, categoryId: 'pokemon', starter: 1 });
  s = run(s, { type: 'DEAL', secrets: [ITEMS[0], ITEMS[1]], caseNo: '26-1234' }, { type: 'DEAL_DONE' });
  s = run(s, ...Array(4).fill({ type: 'REVEAL_NEXT' }), { type: 'START_TURN' });
  s = run(s, ...tap(ITEMS[3]));
  assert.equal(s.screen, 'turn');
  s = run(s, { type: 'GO_HOME' });
  assert.equal(s.screen, 'setup');
  assert.deepEqual(s.secrets, []);
  assert.deepEqual(s.boards, []);
  assert.deepEqual(s.names.slice(0, 2), ['Ann', 'Bo']);
  assert.deepEqual(s.scores.slice(0, 2), [2, 1]);
  assert.equal(s.categoryId, 'pokemon');
  assert.equal(s.starter, 0); // DEAL from home always starts with player 1
  assert.equal(s.sheet, null);
});

test('GO_HOME on setup is a no-op, and works from every game screen', () => {
  const home = createInitialState();
  assert.equal(reducer(home, { type: 'GO_HOME' }), home);
  const dealing = reducer(home, { type: 'DEAL', secrets: [ITEMS[0], ITEMS[1]], caseNo: 'x' });
  for (const st of [dealing, reducer(dealing, { type: 'DEAL_DONE' }), startedGame()]) {
    assert.equal(reducer(st, { type: 'GO_HOME' }).screen, 'setup');
  }
});

/* ---------------- 3-4 players ---------------- */

const START = { type: 'START_TURN' };
const END = { type: 'END_TURN' };
const OK = { type: 'SHEET_CONFIRM' };
const guess = (id) => [{ type: 'SET_MODE', mode: 'guess' }, { type: 'TAP_ITEM', id }, OK];

/** n players, rules; player i holds ITEMS[i]. Returns state at the first player's turn. */
function bigGame(n, rules) {
  let s = run(createInitialState(), { type: 'SET_PLAYERS', count: n }, { type: 'SET_RULES', rules });
  s = run(s, { type: 'DEAL', secrets: ITEMS.slice(0, n), caseNo: 'x' }, { type: 'DEAL_DONE' });
  s = run(s, ...Array(2 * n).fill({ type: 'REVEAL_NEXT' }));
  assert.equal(s.screen, 'handoff');
  return run(s, START);
}
/** Everyone but `p` passes; returns state at p's next turn. */
function passRound(s) {
  return run(s, END, START);
}

test('dealSecrets: n different items', () => {
  for (let i = 0; i < 100; i += 1) {
    const { secrets } = dealSecrets('dogs', 4);
    assert.equal(secrets.length, 4);
    assert.equal(new Set(secrets).size, 4);
  }
});

test('setup: player count is clamped to 2-4 and removing a player clears their slot', () => {
  let s = run(createInitialState(), { type: 'SET_NAME', index: 2, value: 'Cy' }, { type: 'SET_PLAYERS', count: 9 });
  assert.equal(s.count, 4);
  s = run(s, { type: 'SET_PLAYERS', count: 1 });
  assert.equal(s.count, 2);
  assert.equal(s.names[2], '');
  // a deal with the wrong number of secrets is ignored
  s = run(s, { type: 'SET_PLAYERS', count: 3 });
  assert.equal(reducer(s, { type: 'DEAL', secrets: ITEMS.slice(0, 2), caseNo: 'x' }).screen, 'setup');
});

test('clockwise ring: each player hunts the next, three reveals each way, turns go round', () => {
  let s = bigGame(3, 'last');
  assert.deepEqual(s.targets, [1, 2, 0]);
  assert.equal(hunterOf(s, 0), 2);
  assert.equal(s.current, 0);
  s = passRound(s);
  assert.equal(s.current, 1);
  s = passRound(s);
  assert.equal(s.current, 2);
  s = passRound(s);
  assert.equal(s.current, 0);
  assert.equal(s.turn, 4);
});

test('last one standing: solving your target knocks them out and you take their target, fresh board', () => {
  let s = bigGame(3, 'last');
  s = run(s, ...tap(ITEMS[5], ITEMS[6]), END, START); // P0 rules out two, P1's turn
  s = run(s, END, START, END, START); // back to P0
  s = run(s, ...guess(ITEMS[1])); // P0 solves P1
  assert.equal(s.screen, 'turn');
  assert.deepEqual(s.sheet, { type: 'takeover', out: 1, itemId: ITEMS[1] }); // the choice waits
  s = run(s, { type: 'TAKEOVER', keep: false });
  assert.equal(s.screen, 'handoff');
  assert.equal(s.report.took, false);
  assert.deepEqual(s.alive, [true, false, true]);
  assert.equal(s.targets[0], 2); // now hunting whoever P1 was hunting
  assert.deepEqual(s.boards[0], { locked: [], pending: [], wrong: [] }); // fresh
  assert.equal(s.report.kind, 'cracked');
  assert.equal(s.current, 2); // P1 is skipped
  assert.equal(aliveCount(s), 2);
  // P2 solves P0: last one standing
  s = run(s, START, ...guess(ITEMS[0]));
  assert.equal(s.screen, 'over');
  assert.equal(s.winner, 2);
  assert.equal(s.reason, 'solved');
  assert.equal(s.scores[2], 1);
  assert.equal(s.knockouts.length, 2);
});

test('last one standing: running out puts you out and your hunter takes over your target', () => {
  let s = bigGame(3, 'last');
  // P0 rules out everything except ITEMS[0] and ITEMS[2] (P1 really holds ITEMS[1])
  const others = ITEMS.filter((id) => ![ITEMS[0], ITEMS[2], ITEMS[1]].includes(id));
  s = run(s, ...tap(...others, ITEMS[1]), END, START, END, START, END, START);
  s = run(s, ...guess(ITEMS[0])); // wrong, one left
  s = run(s, START, END, START, END, START); // back to P0, last-suspect sheet
  assert.equal(s.sheet.type, 'last');
  s = run(s, OK); // wrong again: out of suspects
  assert.deepEqual(s.alive, [false, true, true]);
  assert.equal(s.report.kind, 'out');
  assert.equal(s.report.takeover, 2); // P2 was hunting P0
  assert.equal(s.targets[2], 1); // P2 now hunts P0's target
  assert.equal(s.screen, 'handoff');
});

test('first to solve: the first solve wins outright', () => {
  let s = bigGame(4, 'first');
  s = run(s, END, START, ...guess(ITEMS[2])); // P1 solves P2
  assert.equal(s.screen, 'over');
  assert.equal(s.winner, 1);
  assert.deepEqual(s.alive, [true, true, true, true]);
});

test('first to solve: running out skips your turns but nobody takes over; last one in wins', () => {
  let s = bigGame(3, 'first');
  const keep = [ITEMS[3], ITEMS[4]]; // P0 never keeps P1's real item
  s = run(s, ...tap(...ITEMS.filter((id) => !keep.includes(id))), END, START, END, START, END, START);
  s = run(s, ...guess(ITEMS[3]), START, END, START, END, START, OK);
  assert.deepEqual(s.alive, [false, true, true]);
  assert.deepEqual(s.targets, [1, 2, 0]); // unchanged: P2 still questions P0
  assert.equal(s.report.takeover, -1);
  assert.equal(s.current, 1);
});

test('rematch in a 3-player game starts with player 1', () => {
  let s = bigGame(3, 'last');
  s = run(s, ...guess(ITEMS[1]), { type: 'TAKEOVER', keep: false }, START, ...guess(ITEMS[0])); // P0 knocked out by P2
  assert.equal(s.screen, 'over');
  s = run(s, { type: 'REMATCH', secrets: ITEMS.slice(3, 6), caseNo: 'y' });
  assert.equal(s.starter, 0);
  assert.equal(s.current, 0);
  assert.deepEqual(s.alive, [true, true, true]);
});

test('restore: a v2 two-player save migrates; a 3-player game survives a refresh', () => {
  const v2 = {
    v: 2,
    state: { ...startedGame(), names: ['Ann', 'Bo'], scores: [1, 2], count: undefined, targets: undefined, alive: undefined, knockouts: undefined },
  };
  const m = restoreState(JSON.stringify(v2));
  assert.equal(m.screen, 'handoff');
  assert.equal(m.count, 2);
  assert.deepEqual(m.targets, [1, 0]);
  assert.deepEqual(m.names.slice(0, 2), ['Ann', 'Bo']);
  const big = run(bigGame(3, 'first'), ...tap(ITEMS[9]));
  const r = restoreState(serialize(big));
  assert.equal(r.count, 3);
  assert.equal(r.rules, 'first');
  assert.equal(r.screen, 'handoff');
});

test('turn timer: set on setup only, kept through rematch and restore, bad values ignored', () => {
  let s = createInitialState();
  assert.equal(s.timer, 0);
  s = run(s, { type: 'SET_TIMER', seconds: 60 });
  assert.equal(s.timer, 60);
  assert.equal(run(s, { type: 'SET_TIMER', seconds: 45 }).timer, 60);
  assert.equal(createInitialState({ timer: 'x' }).timer, 0);
  s = run(s, { type: 'DEAL', secrets: [ITEMS[0], ITEMS[1]], caseNo: '1' });
  assert.equal(run(s, { type: 'SET_TIMER', seconds: 30 }).timer, 60);
  s = run(s, { type: 'GO_HOME' });
  assert.equal(s.timer, 60);
  assert.equal(restoreState(serialize(s)).timer, 60);
});

test('time up: pending rule-outs lock, an open guess closes unguessed, turn passes', () => {
  let s = run(startedGame(), ...tap(ITEMS[3], ITEMS[4]), { type: 'TIME_UP' });
  assert.deepEqual(s.boards[0].locked, [ITEMS[3], ITEMS[4]]);
  assert.deepEqual(s.report, { p: 0, kind: 'ruled', count: 2, timeUp: true });
  assert.equal(s.current, 1);
  s = run(s, { type: 'START_TURN' }, { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[0]));
  assert.equal(s.sheet?.type, 'guess');
  s = run(s, { type: 'TIME_UP' });
  assert.equal(s.sheet, null);
  assert.equal(s.screen, 'handoff');
  assert.equal(s.winner, null);
  assert.deepEqual(s.boards[1].wrong, []);
  assert.equal(run(s, { type: 'TIME_UP' }), s); // only during a turn
});

test('fastest turn is tracked from END_TURN timings and reset on a new deal', () => {
  let s = run(startedGame(), { type: 'END_TURN', ms: 9000 }, { type: 'START_TURN' }, { type: 'END_TURN', ms: 4200 });
  assert.deepEqual(s.fastest, { p: 1, ms: 4200 });
  s = run(s, { type: 'START_TURN' }, { type: 'END_TURN', ms: 7000 });
  assert.deepEqual(s.fastest, { p: 1, ms: 4200 });
  s = run(s, { type: 'START_TURN' }, { type: 'END_TURN' });
  assert.deepEqual(s.fastest, { p: 1, ms: 4200 });
  s = run(s, { type: 'REMATCH', secrets: [ITEMS[2], ITEMS[3]], caseNo: '2' });
  assert.equal(s.fastest, null);
});

test('wrong guesses are counted for the game, even after the winner’s board is reset', () => {
  let s = run(startedGame(), { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[5]), { type: 'SHEET_CONFIRM' });
  assert.equal(s.misses, 1);
  s = run(s, { type: 'START_TURN' }, { type: 'END_TURN' }, { type: 'START_TURN' },
    { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[1]), { type: 'SHEET_CONFIRM' });
  assert.equal(s.screen, 'over');
  assert.equal(s.misses, 1);
  assert.equal(run(s, { type: 'REMATCH', secrets: [ITEMS[2], ITEMS[3]], caseNo: '2' }).misses, 0);
});

test('last one standing: taking over the knocked-out player\'s board keeps their rule-outs', () => {
  let s = bigGame(3, 'last');
  s = run(s, END, START); // P1's turn: P1 (hunting P2) rules out three
  s = run(s, ...tap(ITEMS[5], ITEMS[6], ITEMS[7]), END, START, END, START); // back to P0
  const theirs = s.boards[1];
  s = run(s, ...guess(ITEMS[1])); // P0 solves P1
  // nothing else moves while the choice is open
  for (const a of [END, { type: 'TIME_UP' }, { type: 'SHEET_CANCEL' }, { type: 'SHEET_CONFIRM' }, ...tap(ITEMS[9])]) {
    assert.equal(run(s, a), s);
  }
  s = run(s, { type: 'TAKEOVER', keep: true });
  assert.deepEqual(s.boards[0].locked, theirs.locked);
  assert.equal(s.targets[0], 2);
  assert.equal(remainingIds(s, 0).length, ITEMS.length - 3);
  assert.equal(s.report.took, true);
  assert.equal(s.current, 2);
});

test('restore mid-choice: the knockout stands, a fresh board, the turn passes', () => {
  let s = bigGame(3, 'last');
  s = run(s, ...guess(ITEMS[1]));
  assert.equal(s.sheet?.type, 'takeover');
  const r = restoreState(serialize(s));
  assert.equal(r.screen, 'handoff');
  assert.equal(r.current, 2);
  assert.deepEqual(r.alive, [true, false, true]);
  assert.deepEqual(r.boards[0], { locked: [], pending: [], wrong: [] });
});

test('turn timer: a refresh carries on from the same second, and only for that turn', () => {
  let s = run(startedGame(), { type: 'CLOCK', ms: 12000 });
  s = { ...s, timer: 30 };
  s = restoreState(serialize(restoreState(serialize(s)))); // twice: the second one from the handoff
  assert.deepEqual([s.screen, s.spent], ['handoff', 12000]);
  s = run(s, { type: 'START_TURN' }, { type: 'CLOCK', ms: 5000 });
  assert.equal(s.spent, 12000); // never gives time back
  for (const end of ['END_TURN', 'TIME_UP']) assert.equal(run(s, { type: end }).spent, 0);
  assert.equal(run(s, { type: 'SET_MODE', mode: 'guess' }, ...tap(ITEMS[5]), { type: 'SHEET_CONFIRM' }).spent, 0);
  for (const spent of [-1, 'x', null, 30000]) assert.equal(restoreState(serialize({ ...s, spent })).spent, 0);
  assert.equal(run(createInitialState(), { type: 'CLOCK', ms: 9000 }).spent, 0);
});

/** Deal to the first turn. P0 holds ITEMS[0], P1 holds ITEMS[1]. */
const SECRETS = [ITEMS[0], ITEMS[1]];
const begin = (s, type = 'DEAL') => run(s, { type, secrets: SECRETS }, { type: 'DEAL_DONE' }, ...Array(4).fill({ type: 'REVEAL_NEXT' }), { type: 'START_TURN' });
const duel = (kind) => begin(run(createInitialState(), { type: 'SET_DUEL', duel: kind }));
const guessIt = (id) => [{ type: 'SET_MODE', mode: 'guess' }, { type: 'TAP_ITEM', id }, { type: 'SHEET_CONFIRM' }];

test('best of three: rounds alternate who starts, only the match is a win', () => {
  let s = run(duel('bo3'), ...guessIt(ITEMS[1]));
  assert.deepEqual([s.screen, s.winner, s.rounds, s.scores[0], s.last], ['over', 0, [1, 0], 0, null]);
  assert.ok(midMatch(s) && midMatch(restoreState(serialize(s))));
  s = begin(s, 'NEXT_ROUND');
  assert.deepEqual([s.current, s.rounds], [1, [1, 0]]);
  s = run(s, ...guessIt(ITEMS[0]));
  assert.deepEqual([s.rounds, midMatch(s)], [[1, 1], true]);
  s = begin(s, 'NEXT_ROUND');
  assert.equal(s.current, 0);
  s = run(s, ...guessIt(ITEMS[1]));
  assert.deepEqual([s.rounds, midMatch(s), s.scores[0], s.last.duel], [[2, 1], false, 1, 'bo3']);
  assert.equal(run(s, { type: 'NEXT_ROUND', secrets: SECRETS }), s); // the match is over
  s = begin(s, 'REMATCH');
  assert.deepEqual([s.rounds, s.current, s.scores[0]], [[0, 0], 0, 1]);
});

test('speed duel: each clock carries on from turn to turn, a refresh gives nothing back, running out loses', () => {
  let s = run(duel('speed'), { type: 'CLOCK', ms: 40000 }, { type: 'END_TURN', ms: 40500 });
  assert.deepEqual([s.used, s.spent, s.fastest.ms], [[40500, 0], 0, 40500]);
  s = run(s, { type: 'START_TURN' }, { type: 'SET_MODE', mode: 'guess' }, { type: 'TAP_ITEM', id: ITEMS[5] }, { type: 'SHEET_CONFIRM', ms: 9000 });
  assert.deepEqual([s.used, s.spent], [[40500, 9000], 40500]);
  s = run(s, { type: 'START_TURN' }, { type: 'CLOCK', ms: 60000 });
  s = restoreState(serialize(s));
  assert.deepEqual([s.screen, s.spent, s.used], ['handoff', 60000, [40500, 9000]]);
  s = run(s, { type: 'START_TURN' });
  assert.equal(run(s, { type: 'END_TURN', ms: 61000 }).fastest.ms, 20500);
  s = run(s, { type: 'TIME_UP' });
  assert.deepEqual([s.screen, s.winner, s.reason, s.scores[1]], ['over', 1, 'time', 1]);
});

test('duel settings: kept through home, rematch and old saves, ignored with 3 players', () => {
  let s = run(createInitialState(), { type: 'SET_DUEL', duel: 'speed' }, { type: 'SET_CLOCK', seconds: 300 }, { type: 'SET_DUEL', duel: 'x' }, { type: 'SET_CLOCK', seconds: 7 });
  assert.deepEqual([s.duel, s.clock], ['speed', 300]);
  s = run(begin(s), ...guessIt(ITEMS[1]), { type: 'GO_HOME' }, { type: 'SET_DUEL', duel: 'duel' });
  s = run(restoreState(serialize(s)), { type: 'REMATCH', secrets: SECRETS });
  assert.deepEqual([s.duel, s.clock], ['speed', 300]);
  const { duel: a, clock: b, ...old } = LAST;
  assert.equal(restoreState(serialize({ ...createInitialState(), last: old })).last.duel, 'duel');
  let t = run(createInitialState({ count: 3, duel: 'speed', timer: 30 }), { type: 'DEAL', secrets: ITEMS.slice(0, 3) }, { type: 'DEAL_DONE' }, ...Array(6).fill({ type: 'REVEAL_NEXT' }), { type: 'START_TURN' });
  t = run(t, { type: 'TIME_UP' });
  assert.deepEqual([t.screen, t.spent], ['handoff', 0]);
});

const three = (more) => {
  const s = run(createInitialState({ count: 3, rules: 'one', ...more }), { type: 'DEAL', secrets: ITEMS.slice(0, 3) }, { type: 'DEAL_DONE' });
  return run(s, { type: 'REVEAL_NEXT' }, { type: 'REVEAL_NEXT' }, { type: 'START_TURN' });
};
const nextRound = (s) => run(s, { type: 'NEXT_ROUND' }, { type: 'DEAL_DONE' }, { type: 'REVEAL_NEXT' }, { type: 'REVEAL_NEXT' }, { type: 'START_TURN' });

test('all against one: only the holder sees a secret, askers share a board and go straight on', () => {
  let s = three();
  assert.deepEqual([s.screen, s.round, s.current, s.targets], ['turn', 0, 1, [0, 0, 0]]);
  s = run(s, ...tap(ITEMS[5]), { type: 'END_TURN' });
  assert.deepEqual([s.screen, s.current, s.spent], ['turn', 2, 0]);
  assert.deepEqual(s.boards[2].locked, [ITEMS[5]]);
  s = run(s, { type: 'END_TURN' });
  assert.equal(s.current, 1); // never the holder
  assert.equal(run(s, { type: 'TIME_UP' }).screen, 'handoff');
});

test('all against one: rule out and guess in one turn; a wrong guess misses a turn', () => {
  let s = run(three(), ...tap(ITEMS[5]), ...guessIt(ITEMS[6]));
  assert.deepEqual([s.screen, s.current, s.skip[1], s.wrongs[1]], ['handoff', 2, true, 1]);
  assert.deepEqual(s.boards[0].locked, [ITEMS[5], ITEMS[6]]);
  s = run(restoreState(serialize(s)), { type: 'START_TURN' }, { type: 'END_TURN' });
  assert.deepEqual([s.current, s.skip[1]], [2, false]);
  s = run(s, { type: 'END_TURN' });
  assert.equal(s.current, 1);
  // everyone skipped at once: it still goes round
  s = run(three(), ...guessIt(ITEMS[6]), { type: 'START_TURN' }, ...guessIt(ITEMS[7]));
  assert.deepEqual([s.current, s.skip], [1, [false, false, false, false]]);
});

test('all against one: a round each, points decide, one win at the end', () => {
  let s = run(three(), ...guessIt(ITEMS[0]));
  assert.deepEqual([s.screen, s.winner, s.points, midMatch(s), s.last], ['over', 1, [0, 1, 0, 0], true, null]);
  s = nextRound(restoreState(serialize(s)));
  assert.deepEqual([s.round, s.current, s.boards[0].locked], [1, 2, []]);
  s = nextRound(run(s, { type: 'END_TURN' }, ...guessIt(ITEMS[1])));
  assert.deepEqual([s.round, s.current, s.points], [2, 0, [1, 1, 0, 0]]);
  s = run(s, ...guessIt(ITEMS[2]));
  assert.deepEqual([midMatch(s), s.winner, s.tied, s.scores, s.last.rules], [false, 0, null, [1, 0, 0, 0], 'one']);
  assert.equal(run(s, { type: 'NEXT_ROUND', secrets: ITEMS.slice(0, 3) }), s);
});

test('all against one: ties go to fewer wrong guesses, then are shared; out of cards scores for the holder', () => {
  const level = (first) => {
    let s = run(three(), ...first, ...guessIt(ITEMS[0]));
    const one = s.winner;
    s = nextRound(s);
    s = nextRound(run(s, ...guessIt(ITEMS[1])));
    return [one, run(s, { type: 'END_TURN' }, ...(one === 1 ? [] : [{ type: 'END_TURN' }]), ...guessIt(ITEMS[2]))];
  };
  let [, s] = level([]);
  assert.deepEqual([s.points, s.winner], [[0, 2, 1, 0], 1]);
  s = run(three(), ...guessIt(ITEMS[0]));
  s = run(nextRound(s), ...guessIt(ITEMS[1]));
  s = run(nextRound(s), ...guessIt(ITEMS[2]));
  assert.deepEqual([s.points, s.tied, s.scores], [[1, 1, 1, 0], [0, 1, 2], [1, 1, 1, 0]]);
  s = run(three(), ...guessIt(ITEMS[9]), { type: 'START_TURN' }, { type: 'END_TURN' }, { type: 'END_TURN' }, ...guessIt(ITEMS[0]));
  s = run(nextRound(s), ...guessIt(ITEMS[1]));
  s = run(nextRound(s), ...guessIt(ITEMS[2]));
  assert.deepEqual([s.points, s.tied, s.winner], [[1, 1, 1, 0], [0, 2], 0]);
  // the askers stamp the secret by mistake, down to one wrong card
  s = run(three(), ...tap(...ITEMS.slice(0, -1)), ...guessIt(ITEMS.at(-1)));
  assert.deepEqual([s.screen, s.winner, s.reason, s.points], ['over', 0, 'exhausted', [1, 0, 0, 0]]);
});
