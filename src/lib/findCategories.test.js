import test from 'node:test';
import assert from 'node:assert/strict';
import { findCategories } from './findCategories.js';
import { pickOfTheDay } from './pickOfTheDay.js';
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

test('the pick of the day lasts all day and gets round to every category', () => {
  assert.equal(pickOfTheDay(new Date(2027, 0, 5, 0, 1)), pickOfTheDay(new Date(2027, 0, 5, 23, 59)));
  const seen = new Set(CATEGORIES.map((_, i) => pickOfTheDay(new Date(2027, 0, 1 + i, 12)).id));
  assert.equal(seen.size, CATEGORIES.length);
});
