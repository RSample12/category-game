import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, stamp } from '../src/data/keep.js';
import { memoryPeople } from './dev.js';
import { handlePeople } from './people.js';

const own = (id, name) => ({ id, name, color: 'food', icon: 'cake', cards: Array.from({ length: 12 }, (_, i) => `Card ${i}`) });
const FAMILY = own('own-aaaaaaaa', 'Family');
async function setup(...names) {
  const db = memoryPeople();
  const ask = (uid, op, more) => handlePeople({ op, ...more }, { uid, who: 'x', db });
  for (const n of names) {
    await ask(n, 'hello', { keep: stamp(EMPTY, { ...EMPTY, made: [{ ...FAMILY, id: `own-aaaaaaaa${n}` }] }, 10) });
    await ask(n, 'name', { name: n.toUpperCase(), monster: 2 });
  }
  const meet = async (a, b) => ask(b, 'befriend', { code: (await ask(a, 'invite')).code });
  const key = async (a, b) => (await ask(a, 'friends')).friends.find((f) => f.name === b.toUpperCase())?.key;
  return { ask, meet, key };
}

test('an invite makes both friends, once, and says nothing about accounts', async () => {
  const { ask, meet } = await setup('bo', 'priya');
  const { code } = await ask('bo', 'invite');
  assert.equal((await ask('bo', 'invite')).code, code);
  assert.deepEqual(await ask(null, 'meet', { code }), { by: { name: 'BO', monster: 2 } });
  assert.equal((await ask(null, 'befriend', { code })).error, 'who');
  assert.equal((await ask('bo', 'befriend', { code })).error, 'self');
  assert.deepEqual(await ask('priya', 'befriend', { code }), { friended: true });
  await meet('priya', 'bo');
  for (const [me, them] of [['bo', 'PRIYA'], ['priya', 'BO']]) {
    const { friends, gifts } = await ask(me, 'friends');
    assert.deepEqual(friends.map(({ key, ...f }) => f), [{ name: them, monster: 2 }]);
    assert.deepEqual(gifts, []);
    assert.equal(JSON.stringify(friends).includes(them.toLowerCase()), false); // no account number
  }
});

test('a new invite link stops the old one', async () => {
  const { ask } = await setup('bo', 'priya');
  const { code } = await ask('bo', 'invite');
  const next = await ask('bo', 'invite', { fresh: true });
  assert.notEqual(next.code, code);
  assert.equal((await ask('priya', 'befriend', { code })).error, 'over');
  assert.equal((await ask(null, 'meet', { code })).error, 'over');
  assert.deepEqual(await ask('priya', 'befriend', next), { friended: true });
  assert.equal((await ask('priya', 'befriend', { code: { $ne: 1 } })).error, 'over');
});

test('sending: only to a friend, only your own, there until it has been looked at', async () => {
  const { ask, meet, key } = await setup('bo', 'priya', 'sam');
  await meet('bo', 'priya');
  const toPriya = await key('bo', 'priya');
  const id = 'own-aaaaaaaabo';
  assert.equal((await ask('sam', 'send', { id: 'own-aaaaaaaasam', key: toPriya })).error, 'over'); // somebody else's key
  assert.equal((await ask('bo', 'send', { id: 'own-aaaaaaaapriya', key: toPriya })).error, 'bad');
  for (let i = 0; i < 2; i += 1) assert.deepEqual(await ask('bo', 'send', { id, key: toPriya }), { sent: true });
  const { gifts } = await ask('priya', 'friends');
  assert.equal(gifts.length, 1);
  assert.deepEqual({ ...gifts[0], code: 0 }, { code: 0, key: await key('priya', 'bo'), name: 'Family', color: 'food', icon: 'cake', cards: 12 });
  assert.equal((await ask('priya', 'open', gifts[0])).own.from, 'BO');
  await ask('sam', 'got', gifts[0]);
  assert.equal((await ask('priya', 'friends')).gifts.length, 1);
  await ask('priya', 'got', gifts[0]);
  assert.equal((await ask('priya', 'friends')).gifts.length, 0);
});

test('removing is mutual; blocking keeps them out until you open their invite', async () => {
  const { ask, meet, key } = await setup('bo', 'priya');
  await meet('bo', 'priya');
  await ask('bo', 'send', { id: 'own-aaaaaaaabo', key: await key('bo', 'priya') });
  assert.deepEqual(await ask('priya', 'unfriend', { key: await key('priya', 'bo') }), { friends: [], gifts: [] });
  assert.deepEqual((await ask('bo', 'friends')).friends, []);
  assert.deepEqual(await meet('priya', 'bo'), { friended: true }); // removed isn't blocked
  assert.equal((await ask('priya', 'friends')).gifts.length, 0);

  await ask('priya', 'unfriend', { key: await key('priya', 'bo'), block: true });
  assert.equal((await meet('priya', 'bo')).error, 'over');
  assert.deepEqual(await meet('bo', 'priya'), { friended: true });
  assert.equal((await ask('bo', 'friends')).friends.length, 1);
});

test('deleting an account takes it off every list', async () => {
  const { ask, meet, key } = await setup('bo', 'priya');
  await meet('bo', 'priya');
  await ask('bo', 'send', { id: 'own-aaaaaaaabo', key: await key('bo', 'priya') });
  const { code } = await ask('bo', 'invite');
  await ask('bo', 'forget');
  assert.deepEqual(await ask('priya', 'friends'), { friends: [], gifts: [] });
  assert.equal((await ask(null, 'meet', { code })).error, 'over');
  assert.equal((await ask('bo', 'friends')).error, 'gone');
});
