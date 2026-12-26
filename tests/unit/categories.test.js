import { expect, test } from 'vitest';
import { checkAll, problemsWith } from '../../scripts/category-rules.mjs';

test('every category is valid', () => {
  expect(checkAll().report.filter((r) => r.problems.length)).toEqual([]);
});

test('a broken category is reported', () => {
  const items = ['Rose', 'rose', 'Tulip '].map((name) => ({ id: `flowers-${name.toLowerCase().trim()}`, name }));
  expect(problemsWith({ id: 'flowers', name: 'Flowers', blurb: 'Petals.', items })).toEqual([
    '3 cards, needs 21',
    'two cards share the same id',
    'no icon in src/data/categoryIcons.js',
    '"Tulip " has stray spaces',
  ]);
});
