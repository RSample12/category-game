import test from 'node:test';
import assert from 'node:assert/strict';
import { findCategories } from './findCategories.js';
import { addRecent } from './recent.js';
import { CATEGORIES } from '../data/categories.js';

const ids = (q) => findCategories(CATEGORIES, q).map((r) => r.category.id);

test('an empty search lists everything', () => {
  assert.equal(findCategories(CATEGORIES, '  ').length, CATEGORIES.length);
});

test('category names come before card matches, and the matching card is named', () => {
  const out = findCategories(CATEGORIES, 'bird');
  assert.equal(out[0].category.id, 'birds');
  assert.equal(out[0].card, null);
  const poodle = findCategories(CATEGORIES, 'POODLE');
  assert.deepEqual(poodle.map((r) => [r.category.id, r.card]), [['dogs', 'Poodle']]);
});

test('accents do not matter, and nonsense finds nothing', () => {
  assert.ok(ids('pokemon').includes('pokemon'));
  assert.deepEqual(ids('zzzz'), []);
});

test('played lately keeps the newest three without repeats', () => {
  assert.deepEqual(addRecent(['a', 'b', 'c'], 'b'), ['b', 'a', 'c']);
  assert.deepEqual(addRecent(['a', 'b', 'c'], 'd'), ['d', 'a', 'b']);
});
