import { useCallback, useEffect, useRef, useState } from 'react';
import { House, SignOut } from '@phosphor-icons/react';
import { getCategory, lend } from '../data/categories.js';
import { isAllOnOne, midMatch } from '../game/engine.js';
import { trackGame } from '../lib/analytics.js';
import { buzz } from '../lib/haptics.js';
import { play } from '../lib/sound.js';
import Critter from '../components/Critter.jsx';
import Dealing from '../components/Dealing.jsx';
import Icon from '../components/Icon.jsx';
import LeaveGame from '../components/LeaveGame.jsx';
import TopButtons from '../components/TopButtons.jsx';
import { codeInUrl, markPlayed, putInUrl } from './api.js';
import Door from './Door.jsx';
import Finished from './Finished.jsx';
import Lobby from './Lobby.jsx';
import { MyTurn, Secret, TheirTurn } from './Playing.jsx';
import { announce, hasSecret, list, news, opening, othersIn } from './room.js';
import { useRoom } from './useRoom.js';

const DEALING_MS = 1500;

/** Playing in a room, from the door to the last goodbye. App shows this in place of the one-phone game. */
export default function Online({ entry, onExit }) {
  const { seat, room, here, offline, busy, gone, enter, move, leave, putAway } = useRoom();
  const [dealt, setDealt] = useState(0); // the last deal whose animation has been seen
  const [leaving, setLeaving] = useState(false);
  const top = useRef(null);
  const exit = () => {
    play('close');
    putInUrl(null);
    lend(null);
    onExit();
  };
  const goodbye = () => {
    leave();
    exit();
  };

  let screen = 'door';
  if (seat && !room) screen = 'back';
  else if (room?.phase === 'lobby') screen = 'lobby';
  else if (room?.phase === 'over') screen = 'over';
  else if (room) screen = seat.seen === room.deal || (dealt === room.deal && !hasSecret(room)) ? (room.game.current === room.you ? 'turn' : 'wait') : dealt === room.deal ? 'secret' : 'dealing';
  const at = `${screen}${room?.deal ?? ''}${screen === 'turn' || screen === 'wait' ? `${room.game.turn}-${room.game.targets[room.game.current]}${room.game.sheet?.type === 'takeover' ? 'board' : ''}` : ''}`;

  useEffect(() => {
    if (screen !== 'dealing') return undefined;
    play('shuffle');
    const t = setTimeout(() => {
      setDealt(room.deal);
      if (!hasSecret(room)) putAway(room.deal); // nothing to look at: straight on
    }, DEALING_MS);
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  const [flash, setFlash] = useState('');
  const was = useRef(screen);
  useEffect(() => {
    const from = was.current;
    was.current = screen;
    top.current?.focus({ preventScroll: true });
    // One phone counts the game for everyone. After a refresh (`back`) it was counted already.
    const counting = room?.players.findIndex((p) => !p.gone) === room?.you;
    const fresh = screen === 'dealing' && !(isAllOnOne(room.game) ? room.game.round : room.game.rounds.some(Boolean)); // not the next round of a match
    if (fresh && counting && from !== 'back') trackGame(from === 'over' ? 'rematch' : 'started', room.game, true);
    if (screen === 'lobby' || screen === 'door') setLeaving(false);
    if (screen === 'over') markPlayed();
    if (screen === 'over' && from !== 'over' && from !== 'back') {
      setLeaving(false);
      play(room.game.winner === room.you || room.game.tied?.includes(room.you) ? 'win' : 'lose');
      buzz([30, 60, 30]);
      if (counting && !midMatch(room.game)) trackGame('finished', room.game, true);
    }
    if (screen === 'wait' && from === 'turn') play(['accused', 'out'].includes(room.game.report?.kind) ? 'wrong' : 'close');
    if (screen !== 'turn') {
      setFlash('');
      return undefined;
    }
    if (from === 'wait') play('handoff');
    buzz([20, 60, 20]);
    if (room.game.sheet?.type === 'takeover') {
      play('win');
      setFlash('');
      return undefined;
    }
    setFlash(`${news(room) || (isAllOnOne(room.game) ? opening(room) : '')} Your turn!`.trim());
    const t = setTimeout(() => setFlash(''), 3200);
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  // Somebody walked out and the game goes on.
  const absent = room?.game ? room.players.filter((p) => p.gone).length : 0;
  const noted = useRef(0);
  const [bye, setBye] = useState('');
  useEffect(() => {
    const more = absent > noted.current;
    noted.current = absent;
    if (!more || !room.left) return undefined;
    play('close');
    setBye(`${room.left} left. ${screen === 'turn' ? `You question ${room.players[room.game.targets[room.you]].name}.` : 'The game goes on.'}`);
    const t = setTimeout(() => setBye(''), 3600);
    return () => clearTimeout(t);
  }, [absent]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keeps the screen awake while a room is open: waiting for a friend shouldn't lock the phone.
  useEffect(() => {
    if (!seat || !navigator.wakeLock) return undefined;
    let lock = null;
    let done = false;
    const hold = () => {
      if (document.hidden) return;
      navigator.wakeLock.request('screen').then((l) => (done ? l.release() : (lock = l)), () => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', hold);
      lock?.release();
    };
  }, [!seat]); // eslint-disable-line react-hooks/exhaustive-deps

  const askToLeave = () => {
    play('open');
    setLeaving(true);
  };
  const stay = useCallback(() => {
    play('close');
    setLeaving(false);
  }, []);
  const tools = <TopButtons homeLabel="Home. Leave this room" onHome={askToLeave} />;
  const others = room ? othersIn(room) : [];
  const [outing, setOuting] = useState(null); // whose phone is away, while asking whether to go on without them
  const takeOut = useCallback((player) => {
    play('open');
    setOuting(player);
  }, []);
  const wait = useCallback(() => {
    play('close');
    setOuting(null);
  }, []);
  const asking = outing && screen !== 'lobby' && screen !== 'over' && others.some((p) => p.id === outing.id);
  const stops = room?.game && (others.length < 2 || (isAllOnOne(room.game) && (room.phase === 'game' || midMatch(room.game))));

  let view;
  if (screen === 'door') view = <Door key={gone} entry={gone ? { how: 'code', code: codeInUrl() ?? entry.code } : entry} enter={enter} busy={busy} gone={gone} onExit={exit} />;
  else if (screen === 'back') {
    view = (
      <div className="screen rays leave">
        <div className="fill middle">
          <Critter p={0} />
          <h1>Back to your room…</h1>
        </div>
        <div className="foot">
          <button type="button" className="btn big plain" onClick={goodbye}>
            <Icon of={House} /> Leave and go home
          </button>
        </div>
      </div>
    );
  } else if (screen === 'lobby') view = <Lobby key={room.you} room={room} here={here} move={move} busy={busy} onLeave={others.length ? askToLeave : goodbye} />;
  else if (screen === 'dealing') view = <Dealing one={isAllOnOne(room.game)} count={room.game.count} categoryName={getCategory(room.game.categoryId).name} />;
  else if (screen === 'secret') view = <Secret room={room} tools={tools} onDone={() => putAway(room.deal)} />;
  else if (screen === 'turn') view = <MyTurn key={at} room={room} here={here} move={move} tools={tools} onOut={takeOut} />;
  else if (screen === 'wait') view = <TheirTurn room={room} here={here} move={move} tools={tools} onOut={takeOut} />;
  else view = <Finished key={at} room={room} here={here} move={move} busy={busy} tools={tools} onLeave={askToLeave} />;

  return (
    <div id="app" className="online" ref={top} tabIndex={-1}>
      <p className="sr-only" role="status" aria-live="polite">
        {announce(room, screen)}
      </p>
      <main
        ref={(el) => {
          if (el) el.inert = leaving || !!asking || (busy && screen === 'turn'); // one tap, one move
        }}
      >
        {view}
      </main>
      {(bye || flash) && !leaving && !asking && <p className="flash" aria-hidden="true">{bye || flash}</p>}
      {offline && seat && <p className="flash bad" role="status">No connection. Trying again…</p>}
      {leaving && room && (
        <LeaveGame
          p={room.you}
          title="Leave this room?"
          text={!others.length ? 'The room closes.' : `${list(others.map((p) => p.name))} ${others.length > 1 ? 'stay' : 'stays'} in the room. ${room.phase === 'lobby' || (room.phase === 'over' && !midMatch(room.game)) ? 'You can come back with the same link.' : stops ? 'This game ends.' : 'They play on without you.'}`}
          stayLabel="Stay"
          onStay={stay}
          onLeave={goodbye}
        />
      )}
      {asking && !leaving && (
        <LeaveGame
          p={room.players.findIndex((p) => p.id === outing.id)}
          title={`Go on without ${outing.name}?`}
          text={isAllOnOne(room.game) ? 'This game ends, and the rest of you go back to the room.' : 'They’re out of this game. They can join again after it.'}
          leaveLabel={`Go on without ${outing.name.length > 9 ? 'them' : outing.name}`}
          leaveIcon={SignOut}
          stayLabel="Wait a bit more"
          onStay={wait}
          onLeave={() => {
            move('out', { id: outing.id });
            setOuting(null);
          }}
        />
      )}
    </div>
  );
}
