import { getItem } from '../data/categories.js';
import { isAllOnOne, midMatch } from '../game/engine.js';
import { plural } from '../components/shared.jsx';

/** Questions about a room, and what to say about it. `room` is always the server's view for this phone. */

export const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
/** Everyone in the room but this player. Somebody who left stays in `players` until the game is over. */
export const othersIn = ({ players, you }) => players.filter((p, i) => i !== you && !p.gone);
export const isAway = (here, player) => !!here && !player.gone && !here.includes(player.id);
/** Does this player have a secret in this deal? All against one: only one does. */
export const hasSecret = ({ game, you }) => !isAllOnOne(game) || game.round === you;

/** Ms used of this turn's clock by now: what the server said, and the time since it said so. */
export const usedNow = ({ game, at }) => (game.spent ?? 0) + (game.running ? Date.now() - at : 0);

/** What the last turn came to, said to this player. */
export function news({ game: g, you, players }) {
  const r = g.report;
  if (!r) return '';
  const one = isAllOnOne(g);
  const me = r.p === you;
  const who = me ? 'You' : players[r.p].name;
  const nm = (p) => (p === you ? 'you' : players[p].name);
  const item = r.itemId && getItem(g.categoryId, r.itemId).name;
  if (r.kind === 'left') return `${who} left.`;
  if (r.kind === 'cracked') return `${who} guessed ${item}: ${r.out === you ? 'you’re' : `${nm(r.out)} is`} out!`;
  if (r.kind === 'out') return `${who} guessed ${item}. Wrong, and ${me ? 'you’re' : 'they’re'} out of cards!`;
  if (r.kind === 'accused') return `${who} guessed ${item}. Wrong!${one ? ` ${who} ${me ? 'miss' : 'misses'} a turn.` : ''}`;
  const time = r.timeUp ? 'Time’s up! ' : '';
  return r.count > 0 ? `${time}${who} ruled out ${plural(r.count, 'card')}.` : `${time}${who} ruled nothing out.`;
}

/** Said when nothing has happened yet. */
export function opening({ game: g, you, players }) {
  if (isAllOnOne(g)) return g.round === you ? 'Everyone questions you.' : `Everyone against ${players[g.round].name}.`;
  return '';
}

/** What a screen reader should hear when the screen changes. */
export function announce(room, screen) {
  if (!room) return '';
  const { players, you, game } = room;
  if (screen === 'turn') return `Your turn. ${news(room)}`;
  if (screen === 'wait') return `${players[game.current].name}’s turn. ${game.targets[game.current] === you ? 'Answer their question.' : `They question ${players[game.targets[game.current]].name}.`}`;
  if (screen === 'secret') return 'Your secret is on screen.';
  if (screen === 'over') return game.tied ? 'It’s a tie.' : `${players[game.winner].name} wins${midMatch(game) ? ' the round' : ''}.`;
  const others = othersIn(room).map((p) => p.name);
  return others.length ? `${list(others)} ${others.length > 1 ? 'are' : 'is'} in the room.` : '';
}
