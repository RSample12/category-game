import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from './rooms.js';
import { memoryDb } from './dev.js';
import { getCategory } from '../src/data/categories.js';

/** Rooms with every mode, 2 to 4 phones, and the clock. */
const IDS = getCategory('dogs').items.map((i) => i.id);
const NAMES = ['Bo', 'Priya', 'Sam', 'Lee'];

async function room(count, setup = {}, { start = true } = {}) {
  const db = memoryDb();
  const clock = { at: 1e12 };
  const env = { db, notify: async () => {}, now: () => clock.at };
  const host = await handle({ op: 'create', kit: 2, name: 'Bo', categoryId: 'dogs' }, env);
  const { code } = host.room;
  const tokens = [host.token];
  for (let i = 1; i < count; i += 1) tokens.push((await handle({ op: 'join', kit: 2, code, name: NAMES[i] }, env)).token);
  /** `p` is who, by the order they came in. */
  const send = (p, op, more) => handle({ op, kit: 2, code, token: tokens[p], ...more }, env);
  const data = async () => (await db.get(code))?.data;
  await send(0, 'setup', setup);
  if (start) await send(0, 'deal');
  return { db, env, code, tokens, send, data, clock };
}
const wrongFor = (g) => IDS.find((id) => id !== g.secrets[g.targets[g.current]] && !g.boards[g.current].locked.includes(id));
const guess = async (r, right) => {
  const g = (await r.data()).game;
  return r.send(g.current, 'guess', { turn: g.turn, id: right ? g.secrets[g.targets[g.current]] : wrongFor(g) });
};

test('up to four, only the host sets the mode, and nonsense is left out', async () => {
  const { env, code, send } = await room(4, { rules: 'one', timer: 60 }, { start: false });
  assert.equal((await handle({ op: 'join', kit: 2, code, name: 'Max' }, env)).error, 'full');
  await send(1, 'setup', { rules: 'last' });
  await send(0, 'setup', { rules: 'nope', timer: 7, duel: 'bo3' });
  assert.deepEqual((await send(2, 'get')).room.setup, { duel: 'bo3', rules: 'one', timer: 60, clock: 180 });
  await send(3, 'leave');
  await send(0, 'deal');
  assert.deepEqual(await handle({ op: 'look', kit: 2, code }, env), { host: 'Bo', categoryId: 'dogs', full: false, playing: true });
  assert.equal((await handle({ op: 'join', kit: 2, code, name: 'Max' }, env)).error, 'playing');
});

test('an older phone keeps its rooms for two, and stays out of the new ones', async () => {
  const { env, code } = await room(1, {}, { start: false });
  for (const op of ['look', 'join']) assert.equal((await handle({ op, code, name: 'Old' }, env)).error, 'busy');
  const old = await handle({ op: 'create', name: 'Old', categoryId: 'dogs' }, env);
  const friend = await handle({ op: 'join', kit: 2, code: old.room.code, name: 'New' }, env);
  assert.equal((await handle({ op: 'join', kit: 2, code: old.room.code, name: 'Third' }, env)).error, 'full');
  const dealt = await handle({ op: 'deal', code: old.room.code, token: old.token }, env);
  assert.deepEqual([dealt.room.phase, dealt.room.seats, dealt.room.game.duel, friend.room.you], ['game', 2, 'duel', 1]);
});

test('best of 3: the next round once both are ready, and only the match is a win', async () => {
  const r = await room(2, { duel: 'bo3' });
  let { room: v } = await guess(r, true);
  assert.deepEqual([v.phase, v.game.rounds, v.players.map((p) => p.wins)], ['over', [1, 0], [0, 0]]);
  await r.send(0, 'rematch', { deal: v.deal });
  ({ room: v } = await r.send(1, 'rematch', { deal: v.deal }));
  assert.deepEqual([v.phase, v.deal, v.game.current, v.game.rounds], ['game', 2, 1, [1, 0]]);
  ({ room: v } = await guess(r, false));
  ({ room: v } = await guess(r, true));
  assert.deepEqual([v.game.rounds, v.players.map((p) => p.wins)], [[2, 0], [1, 0]]);
  for (const p of [0, 1]) ({ room: v } = await r.send(p, 'rematch', { deal: v.deal }));
  assert.deepEqual([v.game.rounds, v.game.current], [[0, 0], 1]); // a new match, and the other one starts
});

test('the clock is the server’s: it waits for the first secret, then ends a turn whoever says so', async () => {
  const r = await room(2, { timer: 30 });
  let { room: v } = await r.send(0, 'get');
  assert.deepEqual([v.game.spent, v.game.running], [0, false]);
  r.clock.at += 10000; // still reading
  await r.send(1, 'ready', { deal: 1 }); // not the one who starts
  assert.equal((await r.send(0, 'get')).room.game.running, false);
  await r.send(0, 'ready', { deal: 1 });
  r.clock.at += 20000;
  assert.equal((await r.send(1, 'get')).room.game.spent, 20000);
  assert.equal((await r.send(1, 'time', { turn: 1 })).room.game.turn, 1); // too early
  r.clock.at += 14000;
  ({ room: v } = await r.send(1, 'time', { turn: 1 }));
  assert.deepEqual([v.game.turn, v.game.current, v.game.report.timeUp, v.game.spent], [2, 1, true, 0]);
  // Time up on the phone itself: what was ruled out is kept.
  r.clock.at += 30100;
  ({ room: v } = await r.send(1, 'turn', { turn: 2, out: IDS.slice(0, 2), timeUp: true }));
  assert.deepEqual([v.game.turn, v.game.cards[1], v.game.report.timeUp], [3, 19, true]);
  // Nobody puts the secret away: the clock starts all the same.
  const s = await room(2, { timer: 30 });
  s.clock.at += 60000;
  assert.equal((await s.send(1, 'time', { turn: 1 })).room.game.turn, 2);
});

test('speed duel: only your own turns count, and running out loses', async () => {
  const r = await room(2, { duel: 'speed', clock: 120 });
  await r.send(0, 'ready', { deal: 1 });
  r.clock.at += 50000;
  let { room: v } = await r.send(0, 'turn', { turn: 1, out: [] });
  assert.deepEqual([v.game.used, v.game.spent], [[50000, 0], 0]);
  r.clock.at += 100000;
  ({ room: v } = await r.send(1, 'turn', { turn: 2, out: [] }));
  assert.equal(v.game.spent, 50000);
  r.clock.at += 74000;
  ({ room: v } = await guess(r, true)); // too late
  assert.deepEqual([v.phase, v.game.reason, v.game.winner], ['over', 'time', 1]);
});

test('last one standing: a knockout, their board, and out', async () => {
  const r = await room(3, { rules: 'last' });
  const { secrets } = (await r.data()).game;
  await r.send(0, 'turn', { turn: 1, out: [] });
  const seen = IDS.filter((id) => !secrets.includes(id)).slice(0, 4);
  await r.send(1, 'turn', { turn: 2, out: seen });
  await r.send(2, 'turn', { turn: 3, out: [] });
  let { room: v } = await guess(r, true); // Bo gets Priya
  assert.deepEqual([v.game.sheet.type, v.game.sheet.out, v.game.boards[1].locked, v.game.targets[0]], ['takeover', 1, seen, 2]);
  assert.deepEqual((await r.send(2, 'get')).room.game.boards.map((b) => b.locked.length), [0, 0, 0]);
  assert.equal((await r.send(0, 'guess', { turn: 4, id: secrets[2] })).room.game.turn, 4); // first the board
  ({ room: v } = await r.send(0, 'board', { turn: 4, keep: true }));
  assert.deepEqual([v.game.current, v.game.cards[0], v.game.alive], [2, 17, [true, false, true]]);
  await r.send(2, 'turn', { turn: 5, out: [] });
  ({ room: v } = await guess(r, true));
  assert.deepEqual([v.phase, v.game.winner, v.game.secrets], ['over', 0, secrets]);
});

test('all against one: one secret in play, one board for the askers, a guess in the same turn', async () => {
  const r = await room(3, { rules: 'one' });
  const { secrets } = (await r.data()).game;
  const views = async () => Promise.all([0, 1, 2].map(async (p) => (await r.send(p, 'get')).room.game));
  assert.deepEqual((await views()).map((g) => g.secrets), [[secrets[0], null, null], [null, null, null], [null, null, null]]);
  const out = IDS.filter((id) => !secrets.includes(id)).slice(0, 2);
  await r.send(1, 'turn', { turn: 1, out });
  for (const g of await views()) assert.deepEqual([g.current, g.boards[2].locked], [2, out]);
  let { room: v } = await r.send(2, 'guess', { turn: 2, out: [IDS.find((id) => !secrets.includes(id) && !out.includes(id))], id: secrets[0] });
  assert.deepEqual([v.phase, v.game.points.slice(0, 3), v.game.secrets, v.players.map((p) => p.wins)], ['over', [0, 0, 1], [secrets[0], null, null], [0, 0, 0]]);
  for (const p of [0, 1, 2]) ({ room: v } = await r.send(p, 'rematch', { deal: v.deal }));
  assert.deepEqual([v.phase, v.game.round, v.game.current, v.game.secrets], ['game', 1, 2, [null, null, null]]); // Lee’s own is not up yet
  assert.equal((await r.send(1, 'get')).room.game.secrets[1], secrets[1]);
});

test('leaving a game of three: the others play on; of two, or all against one, it stops', async () => {
  const r = await room(3, { rules: 'last' });
  await r.send(0, 'turn', { turn: 1, out: IDS.slice(0, 1) });
  await r.send(1, 'leave'); // on her turn
  let { room: v } = await r.send(0, 'get');
  assert.deepEqual([v.phase, v.left, v.game.current, v.game.targets[0], v.game.cards[0], v.players[1].gone], ['game', 'Priya', 2, 2, 21, true]);
  assert.equal((await r.send(1, 'get')).error, 'gone');
  assert.equal((await handle({ op: 'get', code: r.code, token: null }, r.env)).error, 'gone');
  await r.send(2, 'leave');
  ({ room: v } = await r.send(0, 'get'));
  assert.deepEqual([v.phase, v.you, v.players.length], ['lobby', 0, 1]);

  const one = await room(4, { rules: 'one' });
  await one.send(3, 'leave');
  assert.deepEqual([(await one.send(0, 'get')).room.phase, (await one.data()).players.length], ['lobby', 3]);
});

test('a phone that is away can be taken out, but not by a guest in the lobby, nor from a duel', async () => {
  const r = await room(3, { rules: 'first' }, { start: false });
  const ids = (await r.data()).players.map((p) => p.id);
  assert.equal((await r.send(1, 'out', { id: ids[2] })).room.players.length, 3);
  await r.send(0, 'deal');
  const { room: v } = await r.send(1, 'out', { id: ids[0] });
  assert.deepEqual([v.phase, v.game.targets[2], v.game.current], ['game', 1, 1]);
  assert.equal((await r.send(0, 'get')).error, 'out');
  assert.equal((await r.send(1, 'out', { id: ids[2] })).room.phase, 'game');
});

test('hundreds of random games: nobody is told a secret that isn’t theirs, and every game ends', async () => {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  for (let n = 0; n < 400; n += 1) {
    const count = pick([2, 3, 4]);
    const r = await room(count, { duel: pick(['duel', 'bo3', 'speed']), rules: pick(['last', 'first', 'one']), timer: pick([0, 30]), clock: 120 });
    const here = [...Array(count).keys()]; // who is still in, by the order they came
    let ended = false;
    for (let i = 0; i < 900 && !ended; i += 1) {
      const d = await r.data();
      if (d.phase === 'lobby') { ended = true; break; }
      const g = d.game;
      const one = g.count > 2 && g.rules === 'one';
      if (d.phase === 'game') {
        for (const p of here) {
          const { room: v } = await r.send(p, 'get');
          const sent = v.game.secrets.map((s, q) => s && q);
          const mine = one ? (v.you === g.round ? [v.you] : []) : [v.you];
          assert.deepEqual(sent.filter((q) => q !== null), mine);
          assert.ok(!r.tokens.some((t) => JSON.stringify(v).includes(t)));
          if (!one && v.game.sheet?.type !== 'takeover') assert.ok(v.game.boards.every((b, q) => q === v.you || !b.locked.length));
        }
        assert.ok(g.alive[g.current] && !d.players[g.current].gone, 'the turn is somebody’s who is here');
        assert.ok(!d.players[g.targets[g.current]].gone, 'and so is who they question');
        assert.notEqual(g.targets[g.current], g.current);
        r.clock.at += pick([100, 5000, 40000]);
        if (Math.random() < 0.02 && here.length) {
          const p = pick(here);
          here.splice(here.indexOf(p), 1);
          await r.send(p, 'leave');
          if (!here.length) ended = true;
          continue;
        }
        const token = d.players[g.current].token;
        const p = r.tokens.indexOf(token);
        const left = IDS.filter((id) => !g.boards[g.current].locked.includes(id));
        if (g.sheet?.type === 'takeover') await r.send(p, 'board', { turn: g.turn, keep: Math.random() < 0.5 });
        else if (Math.random() < 0.3) await r.send(p, 'guess', { turn: g.turn, id: pick(left), out: one ? [pick(left)] : undefined });
        else if (Math.random() < 0.2) await r.send(pick(here), 'time', { turn: g.turn });
        else await r.send(p, 'turn', { turn: g.turn, target: g.targets[g.current], out: left.filter((id) => id !== g.secrets[g.targets[g.current]] && Math.random() < 0.3) });
      } else {
        const before = d.deal;
        if (d.players.some((p) => p.gone)) { ended = true; break; }
        for (const p of here) await r.send(p, 'rematch', { deal: d.deal });
        const now = await r.data();
        assert.equal(now.deal, before + 1);
        if (!(one ? g.round < g.count - 1 : g.count === 2 && g.duel === 'bo3' && Math.max(...g.rounds) < 2)) ended = true;
      }
    }
    assert.ok(ended, 'it ended');
  }
});
