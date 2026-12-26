import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, stamp } from '../src/data/keep.js';
import { memoryPeople } from './dev.js';
import { handlePeople } from './people.js';

const own = (id, n = 12) => ({ id, name: 'Family', color: 'food', icon: 'cake', cards: Array.from({ length: n }, (_, i) => `Card ${i}`) });
const FAMILY = own('own-aaaaaaaa');
const keep = (...made) => stamp(EMPTY, { ...EMPTY, made }, 10);
function setup() {
  const db = memoryPeople();
  return (uid, op, more, who = 'x') => handlePeople({ op, ...more }, { uid, who, owner: uid === 'owner', db });
}

test('an account holds what every phone has, and starts only by signing in', async () => {
  const ask = setup();
  assert.equal((await ask('bo', 'sync', { keep: EMPTY })).error, 'gone');
  assert.equal((await ask(null, 'hello', { keep: EMPTY })).error, 'who');
  assert.deepEqual((await ask('bo', 'hello', { keep: keep(FAMILY) })).keep.made, [FAMILY]);
  const second = await ask('bo', 'hello', { keep: keep(own('own-bbbbbbbb')) });
  assert.equal(second.keep.made.length, 2);
  assert.equal((await ask('priya', 'hello', {})).keep.made.length, 0);
});

test('a link shows the newest cards to anyone, and only what it should', async () => {
  const ask = setup();
  const first = keep(FAMILY, own('own-cccccccc', 5));
  await ask('bo', 'hello', { keep: first });
  assert.equal((await ask('bo', 'link', { id: FAMILY.id })).error, 'bad'); // no name yet
  assert.equal((await ask('bo', 'name', { name: '  ' })).error, 'bad');
  assert.deepEqual((await ask('bo', 'name', { name: ' Bo  B ', monster: 9 })).me, { name: 'Bo B', monster: 0 });
  assert.equal((await ask('bo', 'link', { id: 'own-cccccccc' })).error, 'bad'); // unfinished
  assert.equal((await ask('priya', 'link', { id: FAMILY.id })).error, 'gone');
  const { code } = await ask('bo', 'link', { id: FAMILY.id });
  assert.match(code, /^[a-z0-9]{10}$/);
  assert.equal((await ask('bo', 'link', { id: FAMILY.id })).code, code);

  const seen = await ask(null, 'open', { code });
  assert.deepEqual(seen, { own: { ...FAMILY, from: 'Bo B' }, by: { name: 'Bo B', monster: 0 } }); // nothing about who Bo is
  const changed = { ...FAMILY, name: 'New' };
  const next = stamp(first, { ...first, made: [changed] }, 20);
  await ask('bo', 'sync', { keep: next });
  assert.equal((await ask(null, 'open', { code })).own.name, 'New');
  await ask('bo', 'sync', { keep: stamp(next, { ...next, made: [] }, 30) });
  assert.equal((await ask(null, 'open', { code })).error, 'gone');
  assert.equal((await ask(null, 'open', { code: { $ne: 1 } })).error, 'gone');
});

test('a friend’s category can be kept but not passed off as yours', async () => {
  const ask = setup();
  await ask('priya', 'hello', { keep: keep({ ...FAMILY, from: 'Bo' }) });
  await ask('priya', 'name', { name: 'Priya' });
  assert.equal((await ask('priya', 'link', { id: FAMILY.id })).error, 'bad');
});

test('deleting an account takes its links along, and an old phone can’t bring it back', async () => {
  const ask = setup();
  await ask('bo', 'hello', { keep: keep(FAMILY) });
  await ask('bo', 'name', { name: 'Bo' });
  const { code } = await ask('bo', 'link', { id: FAMILY.id });
  assert.deepEqual(await ask('bo', 'forget'), { forgotten: true });
  assert.equal((await ask(null, 'open', { code })).error, 'gone');
  assert.equal((await ask('bo', 'sync', { keep: keep(FAMILY) })).error, 'gone');
});

test('reports: three people stop a link, and only the owner sees and settles them', async () => {
  const ask = setup();
  await ask('bo', 'hello', { keep: keep(FAMILY) });
  await ask('bo', 'name', { name: 'Bo' });
  const { code } = await ask('bo', 'link', { id: FAMILY.id });
  const report = (who, reason = 'mean') => ask(null, 'report', { code, reason }, who);
  assert.equal((await report('a', 'nonsense')).error, 'gone');
  for (const who of ['a', 'a', 'b']) assert.deepEqual(await report(who), { reported: true });
  assert.equal((await ask(null, 'open', { code })).own.name, 'Family'); // two people so far
  await ask('bo', 'sync', { keep: stamp(keep(FAMILY), { ...EMPTY, made: [{ ...FAMILY, name: 'Innocent' }] }, 20) });
  await report('c', 'adult');
  assert.equal((await ask(null, 'open', { code })).error, 'gone');
  assert.equal((await ask('bo', 'link', { id: FAMILY.id })).error, 'down');

  for (const op of ['reports', 'review']) {
    assert.equal((await ask('bo', op, { code })).error, 'bad');
    assert.equal((await ask(null, op, { code })).error, 'bad');
  }
  assert.equal((await ask('bo', 'sync', {})).me.reports, undefined);
  assert.equal((await ask('owner', 'hello', {})).me.reports, 1);
  const [r] = (await ask('owner', 'reports')).reports;
  assert.deepEqual(r.reasons, ['mean', 'mean', 'adult']);
  assert.equal(JSON.stringify(r).includes('"who"'), false);
  assert.deepEqual(await ask('owner', 'review', { code, down: false }), { reports: [] });
  assert.equal((await ask(null, 'open', { code })).own.name, 'Innocent');

  await report('a');
  await ask('owner', 'review', { code, down: true });
  assert.equal((await ask(null, 'open', { code })).error, 'gone');
  assert.equal((await ask('bo', 'link', { id: FAMILY.id })).error, 'down');
  await report('a');
  assert.deepEqual((await ask('owner', 'reports')).reports, []);
});

test('two phones at the same moment: nothing is lost', async () => {
  const ask = setup();
  await ask('bo', 'hello', {});
  await Promise.all([1, 2, 3].map((n) => ask('bo', 'sync', { keep: keep(own(`own-0000000${n}`)) })));
  assert.equal((await ask('bo', 'sync', {})).keep.made.length, 3);
});
