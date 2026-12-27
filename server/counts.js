/**
 * How many games are played: a number per day, mode, group size and category, and nothing about who.
 * This runs on the server and decides what a phone may add to. The numbers are in the table `counts`.
 */
import { isOurs } from '../src/data/categories.js';
import { DUELS, RULES } from '../src/game/engine.js';

const EVENTS = ['started', 'rematch', 'finished'];
const SCREENS = ['setup', 'dealing', 'reveal', 'handoff', 'turn', 'over', 'room'];
const LIVE = ['https://playguesswork.app', 'https://www.playguesswork.app', 'https://category-game-woad.vercel.app'];

/** Test versions and our own checks are counted apart from the live game. */
export const isTest = (origin) => !LIVE.includes(origin);

/** The line to add one to, or null. Only known words get through, so nobody can fill the table with junk. */
export function lineFor(body) {
  const { event, mode, players, category, online, screen } = body ?? {};
  // A crash is a line of its own kind: `mode` says on which screen, the rest is empty.
  if (event === 'crashed') return { event, mode: SCREENS.includes(screen) ? screen : 'unknown', players: 0, online: screen === 'room', category: '' };
  if (!EVENTS.includes(event) || ![2, 3, 4].includes(players) || !(players === 2 ? DUELS : RULES).includes(mode)) return null;
  // "own" is one a player made. "other" is one this server is too old to know.
  return { event, mode, players, online: online === true, category: category === 'own' || isOurs(category) ? category : 'other' };
}
