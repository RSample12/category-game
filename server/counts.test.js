import test from 'node:test';
import assert from 'node:assert/strict';
import { isTest, lineFor } from './counts.js';

const game = { event: 'finished', mode: 'bo3', players: 2, category: 'dogs', online: true };

test('a game becomes one line, with nothing else that was sent', () => {
  assert.deepEqual(lineFor({ ...game, name: 'Bo', extra: 1 }), game);
  assert.equal(lineFor({ ...game, online: 'yes' }).online, false);
});

test('only what the game really has is counted', () => {
  for (const bad of [null, 'x', {}, { ...game, event: 'won' }, { ...game, players: 5 }, { ...game, mode: 'last' }, { ...game, players: 3 }]) assert.equal(lineFor(bad), null);
  assert.equal(lineFor({ ...game, players: 3, mode: 'one' }).mode, 'one');
});

test('a category somebody made never shows up by name', () => {
  assert.equal(lineFor({ ...game, category: 'own' }).category, 'own');
  assert.equal(lineFor({ ...game, category: 'My class' }).category, 'other');
  assert.equal(lineFor({ ...game, category: { a: 1 } }).category, 'other');
});

test('a crash is counted by screen, and nothing else about it', () => {
  assert.deepEqual(lineFor({ event: 'crashed', screen: 'turn', message: 'Bo' }), { event: 'crashed', mode: 'turn', players: 0, online: false, category: '' });
  assert.equal(lineFor({ event: 'crashed', screen: 'room' }).online, true);
  assert.equal(lineFor({ event: 'crashed', screen: '<b>' }).mode, 'unknown');
});

test('only the real addresses count as the live game', () => {
  assert.equal(isTest('https://playguesswork.app'), false);
  for (const o of [null, 'http://localhost:4173', 'https://category-game-git-x-rs-ample.vercel.app']) assert.equal(isTest(o), true);
});
