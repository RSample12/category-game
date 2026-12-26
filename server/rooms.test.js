import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from './rooms.js';
import { memoryDb } from './dev.js';
import { getCategory } from '../src/data/categories.js';

const IDS = getCategory('dogs').items.map((i) => i.id);

async function room({ start = true } = {}) {
  const db = memoryDb();
  let told = 0;
  const env = { db, notify: async () => { told += 1; } };
  const host = await handle({ op: 'create', name: 'Bo', categoryId: 'dogs' }, env);
  const { code } = host.room;
  const friend = await handle({ op: 'join', code: code.toLowerCase(), name: ' Priya\n ' }, env);
  const tokens = [host.token, friend.token];
  const send = (p, op, more) => handle({ op, code, token: tokens[p], ...more }, env);
  const all = async () => (await db.get(code))?.data;
  if (start) await send(0, 'deal');
  return { db, env, code, tokens, send, all, told: () => told };
}

test('create, look, join, and no third player', async () => {
  const { env, code, send, all } = await room({ start: false });
  assert.match(code, /^[BCDFGHJKLMNPRSTVWZ]{4}$/);
  assert.deepEqual(await handle({ op: 'look', code }, env), { host: 'Bo', categoryId: 'dogs', full: true });
  assert.equal((await handle({ op: 'join', code, name: 'Sam' }, env)).error, 'full');
  assert.equal((await handle({ op: 'join', code: 'QQQQ', name: 'Sam' }, env)).error, 'gone');
  assert.equal((await handle({ op: 'get', code, token: 'nope' }, env)).error, 'gone');
  assert.equal((await handle({ op: 'constructor', code, token: 'nope' }, env)).error, 'gone');
  assert.equal((await send(0, 'constructor')).error, 'bad');
  assert.deepEqual((await all()).players.map((p) => p.name), ['Bo', 'Priya']);
  assert.equal((await send(1, 'deal')).room.phase, 'lobby'); // only the host deals
  assert.equal((await send(1, 'category', { categoryId: 'cats' })).room.categoryId, 'dogs');
});

test('nothing sent to a phone holds the other player’s secret or anyone’s key', async () => {
  const { send, all, tokens } = await room();
  const { secrets } = (await all()).game;
  for (const p of [0, 1]) {
    const { room: r } = await send(p, 'get');
    assert.deepEqual([r.game.secrets[p], r.game.secrets[1 - p]], [secrets[p], null]);
    const sent = JSON.stringify(r);
    assert.ok(!sent.includes(secrets[1 - p]) && !tokens.some((t) => sent.includes(t)));
  }
});

test('a turn: rule-outs land at once, only on your turn, and once', async () => {
  const { send, all } = await room();
  const { secrets } = (await all()).game;
  const out = IDS.filter((id) => id !== secrets[1]).slice(0, 3);
  assert.equal((await send(1, 'turn', { turn: 1, out })).room.game.turn, 1); // not theirs
  await Promise.all([send(0, 'turn', { turn: 1, out }), send(0, 'turn', { turn: 1, out })]);
  const { room: r } = await send(1, 'get');
  assert.deepEqual([r.game.screen, r.game.current, r.game.turn, r.game.cards], ['turn', 1, 2, [18, 21]]);
  assert.deepEqual(r.game.boards[0].locked, []); // which cards is the other player's business
  assert.equal(r.game.report.count, 3);
  await send(1, 'turn', { turn: 2, out: ['nonsense', ...IDS] }); // never an empty board
  assert.equal((await send(0, 'get')).room.game.cards[1], 1);
});

test('a wrong guess passes the turn; the right one ends it, counts, and shows both cards', async () => {
  const { send, all } = await room();
  const { secrets } = (await all()).game;
  const wrong = IDS.find((id) => id !== secrets[1]);
  let { room: r } = await send(0, 'guess', { turn: 1, id: wrong });
  assert.deepEqual([r.phase, r.game.current, r.game.report.kind], ['game', 1, 'accused']);
  ({ room: r } = await send(1, 'guess', { turn: 2, id: secrets[0] }));
  assert.deepEqual([r.phase, r.game.winner, r.game.secrets, r.players.map((p) => p.wins)], ['over', 1, secrets, [0, 1]]);
  // both have to want the rematch, and the other player starts it
  assert.equal((await send(0, 'rematch', { deal: 1 })).room.phase, 'over');
  await send(0, 'rematch', { deal: 1 });
  ({ room: r } = await send(1, 'rematch', { deal: 1 }));
  assert.deepEqual([r.phase, r.deal, r.game.current, r.players.map((p) => p.wins)], ['game', 2, 1, [0, 1]]);
  assert.equal((await send(1, 'rematch', { deal: 1 })).room.deal, 2);
});

test('down to one card: it can be guessed next turn', async () => {
  const { send, all } = await room();
  const { secrets } = (await all()).game;
  await send(0, 'turn', { turn: 1, out: IDS.filter((id) => id !== secrets[1]) });
  await send(1, 'turn', { turn: 2, out: [] });
  const { room: r } = await send(0, 'get');
  assert.deepEqual([r.game.sheet.type, r.game.sheet.itemId], ['last', secrets[1]]);
  assert.equal((await send(1, 'get')).room.game.sheet, null);
  assert.equal((await send(0, 'guess', { turn: 3, id: secrets[1] })).room.game.winner, 0);
});

test('leaving: the one who stays keeps the room and the wins, the last one out closes it', async () => {
  const { send, all, env, code, db } = await room();
  const { secrets } = (await all()).game;
  await send(0, 'guess', { turn: 1, id: secrets[1] });
  await send(1, 'lobby');
  assert.deepEqual(await send(0, 'leave'), { left: true });
  const { room: r } = await send(1, 'get');
  assert.deepEqual([r.you, r.phase, r.left, r.game, r.players.length], [0, 'lobby', 'Bo', null, 1]);
  assert.equal((await handle({ op: 'join', code, name: '' }, env)).room.players[1].name, 'Player 2');
  await send(1, 'leave');
  assert.equal((await db.get(code)).data.players.length, 1);
});
