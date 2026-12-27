import { useCallback, useEffect, useReducer, useRef } from 'react';
import { EyeSlash, Lock } from '@phosphor-icons/react';
import Critter from '../components/Critter.jsx';
import FitName from '../components/FitName.jsx';
import Icon from '../components/Icon.jsx';
import PeekButton from '../components/PeekButton.jsx';
import Turn, { TimerRing } from '../components/Turn.jsx';
import { cx, minutes, useSettled, wordSize } from '../components/shared.jsx';
import { getCategory, getItem } from '../data/categories.js';
import { duelOf, isAllOnOne, limitOf, reducer } from '../game/engine.js';
import { buzz } from '../lib/haptics.js';
import { play } from '../lib/sound.js';
import { soundFor } from '../lib/soundEvents.js';
import { isAway, news, opening, othersIn, usedNow } from './room.js';

/** Your secret, once per deal. */
export function Secret({ room, tools, onDone }) {
  const { game, you, players } = room;
  const one = isAllOnOne(game);
  const first = players[game.current].name;
  const asker = game.targets.findIndex((t, p) => t === you && p !== you);
  const item = getItem(game.categoryId, game.secrets[you]).name;
  const ready = useSettled(room.deal);
  useEffect(() => play('flip'), []);
  return (
    <div className="screen rays reveal">
      <div className="topbar">
        <span className="grow">{one ? `Round ${game.round + 1} of ${game.count}` : game.current === you ? 'You go first' : `${first} goes first`}</span>
        {tools}
      </div>
      <div className="fill">
        <h1>
          <span>Secret for</span> <FitName className="name" text={players[you].name} maxLines={1} min={18} oneLineFloor={0.4} />
        </h1>
        <Critter p={you} />
        <div className="secret" role="img" aria-label={`Your secret is ${item}`}>
          <span>Your secret</span>
          <FitName text={item} maxLines={3} min={16} />
          <span>{getCategory(game.categoryId).name}</span>
        </div>
        <p>Keep it to yourself. {one ? `Everyone will ask you about it, ${first} first. You can peek again any time.` : `${players[asker].name} will ask you about it. You can peek again any time it’s not your turn.`}</p>
      </div>
      <div className="foot">
        <button type="button" className="btn big" disabled={!ready} onClick={onDone}>
          <Icon of={EyeSlash} /> Hide it
        </button>
      </div>
    </div>
  );
}

/** The game waits for a phone that is away. With 3 or more, the others can go on without it. */
function Away({ player, room, onOut }) {
  return othersIn(room).length > 1 ? (
    <>
      <p>{player.name}’s phone is away.</p>
      <button type="button" className="btn" onClick={() => onOut(player)}>Play on without</button>
    </>
  ) : (
    <p>{player.name}’s phone is away. They can come back with the same link.</p>
  );
}

/** While somebody's clock can run out, every phone tells the server when it has. */
function useTimeUp(room, move) {
  const { turn } = room.game;
  const timed = limitOf(room.game) > 0;
  const now = useRef(room);
  now.current = room;
  useEffect(() => {
    if (!timed) return undefined;
    const id = setInterval(() => {
      const { game } = now.current;
      const limit = game.sheet?.type === 'takeover' ? 31000 : limitOf(game) * 1000 + 3500;
      if (usedNow(now.current) > limit) move('time', { turn }, true);
    }, 2000);
    return () => clearInterval(id);
  }, [turn, timed, move]);
}

/**
 * Your turn. Taps stay on this phone; the server gets the turn when it ends, or the guess.
 * The board is the one-phone game's own, playing on a copy of the state without anyone's secret.
 */
export function MyTurn({ room, here, move, tools, onOut }) {
  const [s, dispatch] = useReducer(reducer, room, (r) => ({ ...r.game, spent: usedNow(r) }));
  const now = useRef(s);
  now.current = s;
  useTimeUp(room, move);
  const { running } = room.game;
  useEffect(() => {
    if (!running) move('ready', { deal: room.deal }, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const send = useCallback(
    (action) => {
      const { turn, boards, current, sheet, targets } = now.current;
      const on = { turn, target: targets[current] };
      if (action.type === 'END_TURN' || action.type === 'TIME_UP') move('turn', { ...on, out: boards[current].pending, timeUp: action.type === 'TIME_UP' });
      else if (action.type === 'SHEET_CONFIRM') move('guess', { ...on, id: sheet.itemId, out: boards[current].pending });
      else if (action.type === 'TAKEOVER') move('board', { ...on, keep: action.keep });
      else dispatch(action);
      if (action.type === 'TAP_ITEM') buzz(8);
      else if (action.type === 'END_TURN' || action.type === 'SHEET_CONFIRM') buzz(18);
    },
    [move],
  );
  const before = useRef(s);
  useEffect(() => {
    const name = soundFor(before.current, s);
    before.current = s;
    if (name) play(name);
  }, [s]);
  const target = room.players[room.game.targets[room.you]];
  return <Turn s={s} send={send} tools={tools} note={isAway(here, target) && s.boards[s.current].pending.length === 0 ? <Away player={target} room={room} onOut={onOut} /> : undefined} />;
}

/** Everyone still in and their cards left. For somebody who is out, in place of a board they don't need. */
function Standings({ room }) {
  const { game: g, players } = room;
  const total = getCategory(g.categoryId).items.length;
  return (
    <div className="fill">
      <ul className="race standings" aria-label="Cards left">
        {players.map((x, q) => g.alive[q] && (
          <li key={x.id} className={`p${q}`}>
            <Critter p={q} />
            <span className="who"><FitName text={x.name} maxLines={1} min={11} oneLineFloor={0.5} /></span>
            <span className="track" aria-hidden="true"><i style={{ width: `${(g.cards[q] / total) * 100}%` }} /></span>
            <span className="n">{g.cards[q]} left</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What the bottom of the waiting screen says: how soon it's your turn. */
function whenUp({ game: g, you, players }) {
  if (isAllOnOne(g)) {
    if (g.round === you) return 'This is their board';
    return g.skip[you] ? 'You miss your next turn' : 'Everyone’s board';
  }
  if (!g.alive[you]) return g.rules === 'first' ? 'You’re out, but keep answering' : 'You’re out';
  if (duelOf(g) === 'speed') return `You have ${minutes(g.clock * 1000 - g.used[you])} left`;
  let next = g.current;
  do next = (next + 1) % g.count;
  while (!g.alive[next]);
  return next === you ? 'Your board. You’re up next' : `Your board. ${players[next].name.length > 9 ? 'Someone else' : players[next].name} is up next`;
}

export function TheirTurn({ room, here, move, tools, onOut }) {
  const { game: g, you, players, at } = room;
  const p = g.current;
  const them = players[p];
  const target = g.targets[p];
  const { items } = getCategory(g.categoryId);
  const latest = useRef(room);
  latest.current = room;
  const elapsed = useCallback(() => usedNow(latest.current), []);
  useTimeUp(room, move);
  const limit = limitOf(g);
  const choosing = g.sheet?.type === 'takeover';
  const mine = getItem(g.categoryId, g.secrets[you] ?? '')?.name;
  const away = isAway(here, them) ? them : target !== you && isAway(here, players[target]) ? players[target] : null;
  const asked = target === you;
  // Out for good? Then there's nothing left to do with a board. All against one: the board is everybody's.
  const watching = !g.alive[you];
  const said = choosing ? `${them.name} guessed ${getItem(g.categoryId, g.sheet.itemId).name}: ${g.sheet.out === you ? 'you’re' : `${players[g.sheet.out].name} is`} out!` : news(room) || opening(room) || `${them.name} goes first.`;
  return (
    <div className="screen rays turn waiting">
      <header className="turnbar">
        {limit > 0 && !choosing ? <TimerRing key={`${g.turn}${at}`} p={p} seconds={limit} elapsed={elapsed} onUp={() => {}} quiet /> : <Critter p={p} className="alone" />}
        <div className="grow">
          <h1>
            <FitName className="name" text={`${them.name}’s turn`} maxLines={1} min={10} oneLineFloor={0.35} />
          </h1>
          <span>{g.cards[p]} left, turn {g.turn}</span>
        </div>
        {tools}
      </header>
      <div className="controls">
        <p className="news" role="status">{said}</p>
        <div className={cx('tip', (away ?? them).name.length > 8 && 'long')}>
          {away ? (
            <Away player={away} room={room} onOut={onOut} />
          ) : (
            <>
              <p>{choosing ? `${them.name} is picking a board.` : asked ? `Answer ${them.name}’s question.` : `${them.name} is asking ${players[target].name}.`}</p>
              {mine && (asked || !watching) && (
                <PeekButton className={`answerer p${you}`} secretName={mine} label="Hold to peek" owner="Your secret" ariaLabel="Hold to see your secret card" />
              )}
            </>
          )}
        </div>
      </div>
      {watching ? (
        <Standings room={room} />
      ) : (
        <ul className="fill board" aria-label={isAllOnOne(g) ? 'The askers’ board' : 'Your board'} style={{ '--rows': Math.ceil(items.length / 3) }}>
          {items.map(({ id, name }) => {
            const out = g.boards[you].locked.includes(id);
            return (
              <li key={id} className={cx('card', wordSize(name), out && 'locked')}>
                {name}
                {out && <span className="sr-only">, ruled out</span>}
              </li>
            );
          })}
        </ul>
      )}
      <div className="foot">
        <p className="next">
          <Icon of={Lock} /> {whenUp(room)}
        </p>
      </div>
    </div>
  );
}
