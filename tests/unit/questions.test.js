import { expect, test } from 'vitest';
import { CATEGORIES } from '../../src/data/categories.js';
import { exampleFor } from '../../src/data/questions.js';

test('every category has a question to start with', () => {
  expect(CATEGORIES.filter((c) => !/^[A-Z].{8,32}\?$/.test(exampleFor(c.id) ?? '')).map((c) => c.id)).toEqual([]);
  expect(exampleFor('own-1')).toBe(null);
});
