import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_CARDS, addCards, cleanOwn, isPlayable, newOwn, splitList, toCategory } from './own.js';
import { CATEGORIES, getCategory, lend, publicId, setYours } from './categories.js';
import { createInitialState, dealSecrets, restoreState, serialize } from '../game/engine.js';

const cards = (n) => Array.from({ length: n }, (_, i) => `Card ${i + 1}`);

test('cards: tidied, no doubles, nothing that can’t fit, never over the most', () => {
  assert.deepEqual(addCards(['Mom'], ['  Grandma   Jo ', 'MÖM', '']).cards, ['Mom', 'Grandma Jo']);
  assert.match(addCards(['Mom'], ['mom']).problem, /already in/);
  assert.match(addCards([], ['Bartholomewsson']).problem, /too long a word/);
  assert.match(addCards([], ['A name that goes on and on']).problem, /too long/);
  const full = addCards([], cards(30));
  assert.equal(full.cards.length, MAX_CARDS);
  assert.match(full.problem, /the most/);
});

test('a pasted list: lines keep their commas, one line splits at them', () => {
  assert.deepEqual(splitList('Paris, France\nRome, Italy\n').filter(Boolean), ['Paris, France', 'Rome, Italy']);
  assert.deepEqual(splitList('Mom, Dad,Biscuit').map((x) => x.trim()), ['Mom', 'Dad', 'Biscuit']);
});

test('every category of ours would pass the rules for cards', () => {
  for (const c of CATEGORIES) assert.equal(addCards([], c.items.map((i) => i.name)).problem, null, c.id);
});

test('what a phone sends is cleaned or refused', () => {
  assert.equal(cleanOwn(null), null);
  assert.equal(cleanOwn({ id: 'dogs', cards: cards(12) }), null);
  const c = cleanOwn({ id: newOwn().id, name: 'x'.repeat(99), color: 'red;}', icon: '<b>', cards: [...cards(40), 5], extra: 1 });
  assert.deepEqual([c.name.length, c.color, c.icon, c.cards.length, c.extra], [20, 'characters', 'cake', 21, undefined]);
});

test('one made here deals, survives a refresh, and is nobody else’s business', () => {
  const own = { ...newOwn(), name: 'Family', cards: cards(12) };
  assert.ok(isPlayable(own));
  setYours([own]);
  const s = { ...createInitialState({ categoryId: own.id }), ...dealSecrets(own.id, 4) };
  assert.equal(new Set(s.secrets).size, 4);
  assert.equal(restoreState(serialize(createInitialState({ categoryId: own.id }))).categoryId, own.id);
  assert.equal(publicId(own.id), 'own');
  assert.equal(publicId('dogs'), 'dogs');
  lend({ ...own, cards: cards(15) }); // the room's copy wins
  assert.equal(getCategory(own.id).items.length, 15);
  lend(null);
  assert.deepEqual(getCategory(own.id), toCategory(own));
  setYours([]);
  assert.notEqual(restoreState(serialize(s)).categoryId, own.id); // deleted: back to the default
});
