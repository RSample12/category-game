import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES } from '../src/data/categories.js';
import { EMPTY, stamp } from '../src/data/keep.js';
import { plainRules, question, verdict } from './check.js';
import { devCheck, memoryPeople } from './dev.js';
import { handlePeople } from './people.js';

const own = (id, ...cards) => ({ id: `own-${id}`, name: 'Summer Camp', color: 'food', icon: 'cake', cards: [...cards, ...Array.from({ length: 12 }, (_, i) => `${id} ${i}`)] });
const keep = (...made) => stamp(EMPTY, { ...EMPTY, made }, 10);
let asked = 0;
function setup() {
  const db = memoryPeople();
  const check = (x) => { asked += 1; return devCheck(x); };
  const ask = (uid, op, more, who = 'x') => handlePeople({ op, ...more }, { uid, who, owner: uid === 'owner', db, check });
  ask.join = async (uid, ...made) => {
    await ask(uid, 'hello', { keep: keep(...made) });
    await ask(uid, 'name', { name: uid === 'bo' ? 'Bo' : 'Priya' });
  };
  ask.names = async (uid = null, more = { sort: 'new' }) => (await ask(uid, 'community', more)).list.map((x) => x.own.id);
  return ask;
}
const CAMP = own('aaaaaaaa');

test('a fine one is public right away, and shows nothing about who made it but the name', async () => {
  const ask = setup();
  await ask.join('bo', CAMP);
  assert.equal((await ask(null, 'share', { id: CAMP.id })).error, 'who');
  assert.equal((await ask('bo', 'share', { id: 'own-zzzzzzzz' })).error, 'bad');
  const { share } = await ask('bo', 'share', { id: CAMP.id });
  assert.equal(share.state, 'live');
  const { list, more } = await ask(null, 'community', { sort: 'new' });
  assert.equal(more, false);
  assert.deepEqual(Object.keys(list[0]).sort(), ['code', 'own', 'saves']);
  assert.deepEqual(list[0].own, { ...CAMP, from: 'Bo', pool: list[0].code });
  const before = asked;
  await ask('bo', 'share', { id: CAMP.id });
  assert.equal(asked, before); // nothing new, so nothing to pay for
});

test('somebody else’s can’t be shared as yours', async () => {
  const ask = setup();
  await ask.join('bo', { ...CAMP, from: 'Priya' });
  assert.equal((await ask('bo', 'share', { id: CAMP.id })).error, 'bad');
  const copy = setup();
  await copy.join('bo', CAMP);
  await copy('bo', 'share', { id: CAMP.id });
  await copy.join('priya', { ...CAMP, id: 'own-bbbbbbbb', cards: [...CAMP.cards].reverse() });
  assert.equal((await copy('priya', 'share', { id: 'own-bbbbbbbb' })).share.why.why, 'copy');
});

test('refused, unsure or no checker: nobody sees it, and the owner decides the last two', async () => {
  const ask = setup();
  const [no, unsure, broken] = [own('nnnnnnnn', 'Not ok Tim'), own('uuuuuuuu', 'Unsure Ann'), own('bbbbbbbb', 'Broken')];
  await ask.join('bo', no, unsure, broken);
  const said = (await ask('bo', 'share', { id: no.id })).share;
  assert.deepEqual([said.state, said.why], ['no', { why: 'private', card: 'Not ok Tim' }]);
  assert.equal((await ask('bo', 'share', { id: unsure.id })).share.state, 'checking');
  assert.equal((await ask('bo', 'share', { id: broken.id })).share.state, 'checking');
  assert.deepEqual(await ask.names(), []);

  for (const op of ['checks', 'judge', 'sharing', 'forgive']) {
    assert.equal((await ask('bo', op, {})).error, 'bad');
    assert.equal((await ask(null, op, {})).error, 'bad');
  }
  assert.equal((await ask('owner', 'hello', {})).me.reports, 2);
  const [a, b] = (await ask('owner', 'checks')).unsure;
  assert.equal(a.why.card, 'Unsure Ann');
  assert.equal(a.own.from, 'Bo');
  assert.equal((await ask('owner', 'judge', { code: a.code, v: a.v + 1, what: 'yes' })).unsure.length, 2); // it changed since: look again
  await ask('owner', 'judge', { code: a.code, v: a.v, what: 'yes' });
  assert.equal((await ask('owner', 'judge', { code: b.code, v: b.v, what: 'no' })).unsure.length, 0);
  assert.deepEqual(await ask.names(), [unsure.id]);
  assert.deepEqual((await ask('bo', 'shares')).shares.map((s) => s.state), ['no', 'live', 'no']);
});

test('changes are checked again, and the old version stays up meanwhile', async () => {
  const ask = setup();
  const first = keep(CAMP);
  await ask.join('bo', CAMP);
  await ask('bo', 'share', { id: CAMP.id });
  const next = stamp(first, { ...first, made: [{ ...CAMP, name: 'New', cards: ['Unsure', ...CAMP.cards] }] }, 20);
  await ask('bo', 'sync', { keep: next });
  const shown = async () => (await ask(null, 'community', { sort: 'new' })).list[0]?.own.name;
  assert.equal(await shown(), 'Summer Camp');
  const { share } = await ask('bo', 'share', { id: CAMP.id });
  assert.deepEqual([share.state, share.next], ['live', 'checking']);
  assert.equal(await shown(), 'Summer Camp');
  const [x] = (await ask('owner', 'checks')).unsure;
  await ask('owner', 'judge', { code: x.code, v: x.v, what: 'yes' });
  assert.equal(await shown(), 'New');
  await ask('bo', 'sync', { keep: stamp(next, { ...next, made: [] }, 30) });
  assert.equal(await shown(), undefined); // deleting it takes it out
});

test('saves are counted once a connection, and Popular needs a few', async () => {
  const ask = setup();
  await ask.join('bo', CAMP);
  await ask('bo', 'share', { id: CAMP.id });
  const [{ code }] = (await ask(null, 'community', { sort: 'new' })).list;
  for (const who of ['a', 'a', 'b']) await ask(null, 'save', { code, on: true }, who);
  assert.deepEqual(await ask.names(null, { sort: 'popular' }), []);
  await ask(null, 'save', { code, on: true }, 'c');
  assert.deepEqual(await ask.names(null, { sort: 'popular' }), [CAMP.id]);
  await ask(null, 'save', { code, on: false }, 'c');
  assert.equal((await ask('bo', 'shares')).shares[0].saves, 2);
  assert.deepEqual(await ask.names(null, { q: 'SUMMER' }), [CAMP.id]);
  assert.deepEqual(await ask.names(null, { q: 'aaaaaaaa 11' }), [CAMP.id]);
  assert.deepEqual(await ask.names(null, { q: 'nothing' }), []);
});

test('three flags hide one; two taken down and somebody can’t share until the owner lets them', async () => {
  const ask = setup();
  const mine = [CAMP, own('bbbbbbbb'), own('cccccccc')];
  await ask.join('bo', ...mine);
  for (const { id } of mine) await ask('bo', 'share', { id });
  const codeOf = async (id) => (await ask(null, 'community', { sort: 'new' })).list.find((x) => x.own.id === id).code;
  const code = await codeOf(CAMP.id);
  assert.equal((await ask(null, 'flag', { code, reason: 'nonsense' }, 'a')).error, 'gone');
  for (const who of ['a', 'a', 'b']) await ask(null, 'flag', { code, reason: 'mean' }, who);
  assert.equal((await ask.names()).length, 3);
  await ask(null, 'flag', { code, reason: 'adult' }, 'c');
  assert.equal((await ask.names()).length, 2);
  assert.equal((await ask('bo', 'share', { id: CAMP.id })).error, 'down');
  await ask('bo', 'unshare', { id: CAMP.id }); // taking it back doesn't clear the record
  let [f] = (await ask('owner', 'checks')).flagged;
  assert.deepEqual([f.reasons, f.hidden], [['mean', 'mean', 'adult'], true]);
  await ask('owner', 'judge', { code, v: f.v, what: 'keep' });
  assert.equal((await ask.names()).length, 3);

  for (const { id } of mine.slice(0, 2)) {
    const c = await codeOf(id);
    await ask(null, 'flag', { code: c, reason: 'mean' }, 'a');
    [f] = (await ask('owner', 'checks')).flagged;
    await ask('owner', 'judge', { code: c, v: f.v, what: 'down' });
  }
  assert.deepEqual(await ask.names(), ['own-cccccccc']);
  const { stopped } = await ask('owner', 'checks');
  assert.deepEqual(stopped, [{ uid: 'bo', name: 'Bo' }]);
  assert.equal((await ask('bo', 'share', { id: 'own-cccccccc' })).error, 'stopped');
  await ask('owner', 'forgive', { uid: 'bo' });
  assert.deepEqual((await ask('owner', 'checks')).stopped, []);
});

test('the owner can close it, and nobody has more than three waiting', async () => {
  const ask = setup();
  const four = ['a', 'b', 'c', 'd'].map((x) => own(x.repeat(8), 'Unsure'));
  await ask.join('bo', ...four);
  await ask('owner', 'sharing', { open: false });
  assert.equal((await ask('bo', 'share', { id: four[0].id })).error, 'closed');
  await ask('owner', 'sharing', { open: true });
  for (const { id } of four.slice(0, 3)) await ask('bo', 'share', { id });
  assert.equal((await ask('bo', 'share', { id: four[3].id })).error, 'full');
  await ask('bo', 'forget');
  assert.deepEqual((await ask('owner', 'checks')).unsure, []);
});

test('plain rules: rude words, phone numbers and links, but not innocent look-alikes', () => {
  const why = (card) => plainRules({ ...own('x', card), from: 'Bo' })?.why;
  for (const x of ['What the fuck', 'Sh1t', 'PORN']) assert.equal(why(x), 'adult', x);
  for (const x of ['555-1234', '(212) 555 0123', '+44 7700 900123', 'bo@mail.com', 'www.site', 'evil.com', '@bo_b', 'Call 5551234567']) assert.equal(why(x), 'contact', x);
  for (const x of ['1939-1945', 'Scunthorpe', 'Shiitake', 'Dr. No', 'Cockatoo', 'Blink-182', 'Area 51', '2001', 'Essex', 'P!nk', '50,000 Feet', 'Mr. Bean']) assert.equal(why(x), undefined, x);
  const dogs = CATEGORIES.find((c) => c.id === 'dogs').items.map((i) => i.name);
  assert.equal(plainRules({ ...own('x'), from: 'Bo', cards: [...dogs.slice(0, 18), 'Rex', 'Fido'] }).why, 'copy');
});

test('the checker’s answer: only a clear yes is a yes', () => {
  const x = { ...own('x', 'Tim'), from: 'Bo' };
  const says = (body, stop_reason = 'end_turn') => verdict({ stop_reason, content: [{ type: 'thinking' }, { type: 'text', text: typeof body === 'string' ? body : JSON.stringify(body) }] }, x);
  assert.equal(says({ verdict: 'fine', why: 'other', card: '', note: '' }).verdict, 'fine');
  assert.deepEqual(says({ verdict: 'not_ok', why: 'private', card: 'Tim', note: 'n' }), { verdict: 'no', why: 'private', card: 'Tim', note: 'n' });
  assert.equal(says({ verdict: 'not_ok', why: 'private', card: 'made up', note: '' }).card, '');
  for (const odd of [says('nope'), says({ verdict: 'FINE' }), says({ verdict: 'fine' }, 'refusal'), says({ verdict: 'fine' }, 'max_tokens'), verdict(null, x)]) assert.equal(odd.verdict, 'unsure');
  assert.equal(JSON.stringify(question({ ...x, uid: 'secret' })).includes('secret'), false);
});
