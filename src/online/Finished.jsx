import { ArrowCounterClockwise, Cards, CheckCircle, SignOut, SquaresFour } from '@phosphor-icons/react';
import Icon from '../components/Icon.jsx';
import Over from '../components/Over.jsx';
import { isAllOnOne, midMatch } from '../game/engine.js';
import { isAway, list, othersIn } from './room.js';

/** The end of a round or a game, and what everyone wants next. */
export default function Finished({ room, here, move, busy, tools, onLeave }) {
  const { game, players, you, again, deal } = room;
  const asked = again.includes(players[you].id);
  const scores = players.map((p) => p.wins);
  const s = { ...game, scores };
  const more = midMatch(game);
  const missing = othersIn(room).filter((p) => !again.includes(p.id));
  const someLeft = players.some((p) => p.gone); // then everybody goes back to the room, to see who still plays
  const next = isAllOnOne(game) ? game.round + 2 : game.rounds[0] + game.rounds[1] + 1;
  const waiting = othersIn(room).filter((p) => again.includes(p.id)).map((p) => p.name);
  const away = asked && missing.filter((p) => isAway(here, p)).map((p) => p.name);
  return (
    <Over s={s} tools={tools}>
      {!someLeft && !asked && waiting.length > 0 && (
        <p className="ready" role="status">
          <Icon of={CheckCircle} /> {list(waiting)} {waiting.length > 1 ? (more ? 'are ready' : 'want a rematch') : more ? 'is ready' : 'wants a rematch'}
        </p>
      )}
      {someLeft ? (
        <button type="button" className="btn big" disabled={busy} onClick={() => move('lobby')}>
          <Icon of={SquaresFour} /> Back to the room
        </button>
      ) : (
        <button type="button" className="btn big" disabled={asked || busy} onClick={() => move('rematch', { deal })}>
          <Icon of={more ? Cards : ArrowCounterClockwise} /> {asked ? (missing.length > 1 ? `Waiting for ${missing.length} others` : 'Waiting for the other player') : more ? `Deal round ${next}` : 'Rematch'}
        </button>
      )}
      {away?.length > 0 && <p role="status">{list(away)}: phone is away</p>}
      <div className="pair">
        {!someLeft && (
          <button type="button" className="btn" disabled={busy} onClick={() => move('lobby')}>
            <Icon of={SquaresFour} /> Change game
          </button>
        )}
        <button type="button" className="btn" onClick={onLeave}>
          <Icon of={SignOut} /> Leave room
        </button>
      </div>
    </Over>
  );
}
