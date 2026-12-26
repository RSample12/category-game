import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionOf, flood, tooMany } from './limits.js';

const counter = () => {
  const n = {};
  return async (key) => (n[key] = (n[key] ?? 0) + 1);
};

test('opening rooms over and over stops, for that connection only', async () => {
  const hit = counter();
  for (let i = 0; i < 40; i += 1) assert.equal(await tooMany('rooms', 'create', 'a', hit), false);
  assert.equal(await tooMany('rooms', 'create', 'a', hit), true);
  assert.equal(await tooMany('rooms', 'create', 'b', hit), false);
  assert.equal(await tooMany('rooms', 'join', 'a', hit), false);
});

test('moves are never counted, and a broken counter stops nobody', async () => {
  const broken = async () => { throw new Error('down'); };
  const quiet = console.error;
  console.error = () => {};
  assert.equal(await tooMany('rooms', 'turn', 'a', broken), false);
  assert.equal(await tooMany('rooms', 'create', 'a', broken), false);
  assert.equal(await tooMany('rooms', 'constructor', 'a', broken), false);
  console.error = quiet;
});

test('a flood is refused until the next minute', () => {
  for (let i = 0; i < 900; i += 1) assert.equal(flood('a', 1e6), false);
  assert.equal(flood('a', 1e6), true);
  assert.equal(flood('b', 1e6), false);
  assert.equal(flood('a', 1e6 + 61000), false);
});

test('an address is scrambled, and one home counts as one', async () => {
  const code = (ip) => connectionOf(ip, 'secret');
  assert.match(await code('1.2.3.4'), /^[0-9a-f]{24}$/);
  assert.notEqual(await code('1.2.3.4'), await code('1.2.3.5'));
  assert.notEqual(await code('1.2.3.4'), await connectionOf('1.2.3.4', 'other'));
  assert.equal(await code('2001:db8:1:2:3:4:5:6'), await code('2001:0db8:1:2::9'));
  assert.notEqual(await code('2001:db8:1:2::1'), await code('2001:db8:1:3::1'));
});
