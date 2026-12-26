import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, cleanKeep, merge, stamp } from './keep.js';

const own = (n, name = `C${n}`, cards = ['a', 'b']) => ({ id: `own-0000000${n}`, name, color: 'food', icon: 'cake', cards });
const add = (x, c, t) => stamp(x, { ...x, made: [c, ...x.made.filter((o) => o.id !== c.id)] }, t);
const drop = (x, c, t) => stamp(x, { ...x, made: x.made.filter((o) => o.id !== c.id) }, t);
const heart = (x, id, t) => stamp(x, { ...x, saved: x.saved.includes(id) ? x.saved.filter((s) => s !== id) : [id, ...x.saved] }, t);
const same = (a, b) => {
  const sort = (x) => ({ made: [...x.made].sort((p, q) => (p.id < q.id ? -1 : 1)), saved: [...x.saved].sort(), at: x.at });
  assert.deepEqual(sort(a), sort(b));
};

test('two phones agree, whichever way round they meet', () => {
  const both = add(EMPTY, own(1), 10);
  const a = heart(add(add(both, own(2), 20), own(1, 'Newer'), 40), 'dogs', 50);
  const b = drop(add(both, own(3), 30), own(1), 35); // removed there before it was changed here
  same(merge(a, b), merge(b, a));
  const m = merge(a, b);
  assert.deepEqual(m.made.map((c) => c.name), ['C3', 'Newer', 'C2']);
  same(merge(m, a), m); // meeting again changes nothing
  same(merge(m, b), m);
  assert.deepEqual(merge(m, drop(m, own(2), 60)).made.map((c) => c.name), ['C3', 'Newer']);
  assert.deepEqual(merge(heart(m, 'dogs', 70), m).saved, []);
});

test('things kept before there were accounts are not lost', () => {
  const old = cleanKeep({ v: 1, made: [own(1)], saved: ['dogs'] });
  assert.deepEqual(merge(EMPTY, old).made, [own(1)]);
  assert.deepEqual(merge(old, EMPTY).saved, ['dogs']);
  assert.deepEqual(merge(old, heart(old, 'dogs', 5)).saved, []);
});

test('a phone whose clock is behind can still change its mind', () => {
  const x = add(EMPTY, own(1), 1000);
  assert.deepEqual(merge(x, drop(x, own(1), 5)).made, []);
});

test('nonsense is dropped', () => {
  assert.deepEqual(cleanKeep(null), EMPTY);
  assert.deepEqual(cleanKeep({ made: 'x', saved: ['nope', 'dogs', 'dogs'], at: { dogs: 'soon', 'own-00000001': 3, __proto__: 4, junk: 5 } }), { made: [], saved: ['dogs'], at: { 'own-00000001': 3 } });
});
