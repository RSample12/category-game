import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Cards, Crosshair, Lock, Stamp } from '@phosphor-icons/react';
import { getCategory, getItem } from '../data/categories.js';
import { aliveCount, isAllOnOne, limitOf, remainingIds } from '../game/engine.js';
import { cx, minutes, nameOf, plural, useSettled, wordSize } from './shared.jsx';
import { play } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import Critter from './Critter.jsx';
import FirstTurn, { helped, needsHelp } from './FirstTurn.jsx';
import FitName from './FitName.jsx';
import Icon from './Icon.jsx';
import PeekButton from './PeekButton.jsx';

/** Milliseconds since this turn started, not counting time spent paused. `spent` is from before a refresh. */
function useStopwatch(paused, spent) {
  const banked = useRef(spent);
  const since = useRef(null);
  if (since.current === null) since.current = Date.now();
  const stopped = useRef(false);
  useEffect(() => {
    if (!paused) return undefined;
    banked.current += Date.now() - since.current;
    stopped.current = true;
    return () => {
      since.current = Date.now();
      stopped.current = false;
    };
  }, [paused]);
  return useCallback(() => banked.current + (stopped.current ? 0 : Date.now() - since.current), []);
}

/**
 * The player's Critter inside a ring that empties. Coral for the last ten seconds, a tick and
 * buzz for the last five. At zero it calls onUp: the turn ends and anything ruled out is kept
 * (in a speed duel, the game ends).
 * onSecond gets the time used, once for every number shown, so it can be saved. `quiet`: somebody else's clock.
 */
export function TimerRing({ p, seconds, elapsed, onUp, onSecond, quiet }) {
  const total = seconds * 1000;
  const [ms, setMs] = useState(elapsed);
  const ticked = useRef(null);
  const done = useRef(false);
  useEffect(() => {
    const id = setInterval(() => setMs(elapsed()), 100);
    return () => clearInterval(id);
  }, [elapsed]);
  const left = Math.max(0, total - ms);
  const secs = Math.ceil(left / 1000);
  useEffect(() => {
    if (secs > 0) onSecond?.(total - secs * 1000);
  }, [secs, total, onSecond]);
  useEffect(() => {
    if (secs > 0 && secs <= 5 && ticked.current !== secs) {
      ticked.current = secs;
      if (!quiet) {
        play('tick');
        buzz(10);
      }
    }
    if (left === 0 && !done.current) {
      done.current = true;
      if (!quiet) buzz([20, 40, 20]);
      onUp();
    }
  }, [secs, left, onUp, quiet]);
  return (
    <div className={cx('clock', secs <= 10 && 'low')}>
      <svg viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r="34" />
        <circle className="hand" cx="38" cy="38" r="34" pathLength="1" strokeDasharray={`${left / total} 2`} transform="rotate(-90 38 38)" />
      </svg>
      <Critter p={p} />
      <b aria-hidden="true">{seconds > 90 ? minutes(left) : secs}</b>
      {/* Screen readers hear the time only when it matters, not every second. */}
      <span className="sr-only" role="status">
        {secs === 10 ? '10 seconds left' : ''}
      </span>
    </div>
  );
}

/** Full screen: is that your guess? The clock above keeps running. */
function Confirm({ s, send, elapsed }) {
  const ref = useRef(null);
  const item = getItem(s.categoryId, s.sheet.itemId);
  const target = s.targets[s.current];
  const opp = nameOf(s, target);
  const one = isAllOnOne(s);
  const last = remainingIds(s, s.current).length === 1;
  const knocksOut = s.count > 2 && s.rules === 'last' && aliveCount(s) > 2;
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && send({ type: 'SHEET_CANCEL' });
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [send]);
  return (
    <div className="confirm" role="dialog" aria-labelledby="sure" aria-describedby="sure-then" tabIndex={-1} ref={ref}>
      <div className="fill">
        <h2 id="sure">
          <FitName className="fit" text={`Does ${opp} have it?`} maxLines={2} min={18} oneLineFloor={0.7} />
        </h2>
        <Critter p={target} />
        <div className="guess-card">
          <FitName text={item.name} maxLines={3} min={16} oneLineFloor={0.6} />
        </div>
        <div className="then" id="sure-then">
          <p>{one ? 'Right, and you score a point.' : last ? 'It’s your last card.' : knocksOut ? `Right, and ${opp} is out.` : 'Right, and you win.'}</p>
          <p>{one ? (last ? `Wrong, and ${opp} scores.` : 'Wrong, and you miss your next turn.') : last ? `Wrong, and you ${s.count > 2 ? 'are out' : 'lose'}.` : 'Wrong, and your turn ends.'}</p>
        </div>
      </div>
      <div className="foot">
        <button type="button" className="btn" onClick={() => send({ type: 'SHEET_CANCEL' })}>
          {last ? 'Not yet' : 'Cancel'}
        </button>
        <button type="button" className="btn big" onClick={() => send({ type: 'SHEET_CONFIRM', ms: elapsed() })}>
          <Icon of={Crosshair} /> {item.name.length <= 12 ? `Guess ${item.name}` : 'Make this guess'}
        </button>
      </div>
    </div>
  );
}

/** Last one standing, after a knockout: one of the two boards must be chosen. No clock here. */
function KnockedOut({ s, send, tools }) {
  const ref = useRef(null);
  const { out, itemId } = s.sheet;
  const name = nameOf(s, out);
  const left = remainingIds(s, out).length;
  const total = getCategory(s.categoryId).items.length;
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div className="screen rays knocked" role="dialog" aria-labelledby="out-title" tabIndex={-1} ref={ref}>
      <div className="topbar">
        <span className="grow">Turn {s.turn}</span>
        {tools}
      </div>
      <div className="fill">
        <h1 id="out-title">
          <FitName className="fit" text={`${name} is out!`} maxLines={2} min={22} oneLineFloor={0.6} />
        </h1>
        <Critter p={out} />
        <div className="guess-card">
          <FitName text={getItem(s.categoryId, itemId).name} maxLines={2} min={16} oneLineFloor={0.6} />
          <span className="stamp">Got it!</span>
        </div>
      </div>
      <div className="foot">
        <p className="say">Next you question {nameOf(s, s.targets[s.current])}. Which board do you want?</p>
        <button type="button" className="btn choice hot" onClick={() => send({ type: 'TAKEOVER', keep: true })}>
          <Icon of={Stamp} />
          <span className="two">
            <b>Take {name}’s board</b>
            <span>{left === total ? `${name} ruled nothing out.` : `${plural(left, 'card')} left. ${name} ruled out the rest.`}</span>
          </span>
        </button>
        <button type="button" className="btn choice" onClick={() => send({ type: 'TAKEOVER', keep: false })}>
          <Icon of={Cards} />
          <span className="two">
            <b>Start fresh</b>
            <span>All {total} cards, no stamps.</span>
          </span>
        </button>
      </div>
    </div>
  );
}

/** One card on the board. `memo`: a tap, or a second on the clock, only draws the cards it changed. */
const BoardCard = memo(function BoardCard({ id, name, look, wrong, just, disabled, send }) {
  const said = wrong ? ', guessed wrong' : look === 'locked' ? ', ruled out' : look === 'out' ? ', ruled out this turn, tap to undo' : '';
  return (
    <button
      type="button"
      data-id={id}
      className={cx('card', wordSize(name), look, just && 'just')}
      disabled={disabled}
      aria-label={`${name}${said}`}
      onClick={() => send({ type: 'TAP_ITEM', id })}
    >
      <span className="nm">{name}</span>
      {look === 'out' && <span className="stamp">Out!</span>}
    </button>
  );
});

/** `paused` stops the clock while "Leave this game?" covers the screen. `note` takes the place of the tip. */
export default function Turn({ s, send, tools, paused, note }) {
  const here = !!s.secrets[s.targets[s.current]]; // one phone. In a room, the other player's secret isn't on it
  // Everyone's first turn of the first game. Not while a room's clock runs: the server can't stop it.
  const [help, setHelp] = useState(() => s.turn <= s.count && (here || !limitOf(s)) && needsHelp());
  const elapsed = useStopwatch(paused || help, s.spent); // each turn mounts this screen fresh
  const timeUp = useCallback(() => send({ type: 'TIME_UP' }), [send]);
  const second = useCallback((ms) => send({ type: 'CLOCK', ms }), [send]);
  const board = useRef(null);
  const scrolled = useRef(0);
  const asked = useRef(null); // the card being confirmed, to come back to
  const sheet = s.sheet?.type ?? null;

  // The board goes away while a guess is confirmed: put its scroll and the focus back after.
  if (s.sheet) asked.current = s.sheet.itemId;
  useLayoutEffect(() => {
    if (sheet || !board.current || !asked.current) return;
    board.current.scrollTop = scrolled.current;
    board.current.querySelector(`[data-id="${asked.current}"]`)?.focus({ preventScroll: true });
    asked.current = null;
  }, [sheet]);

  const one = isAllOnOne(s); // one board for every asker, and the phone doesn't change hands
  const ready = useSettled(s.turn) || !one; // so a double tap on End turn can't end the next one too

  const main = useRef(null);
  useLayoutEffect(() => {
    if (main.current) main.current.inert = help; // React 18 drops the attribute
  }, [help]);

  if (sheet === 'takeover') return <KnockedOut s={s} send={send} tools={tools} />;

  const p = s.current;
  const b = s.boards[p];
  const guessing = s.mode === 'guess';
  const pending = b.pending.length;
  const left = remainingIds(s, p).length;
  const target = s.targets[p];
  const opp = nameOf(s, target);
  const limit = limitOf(s);

  let tip;
  if (guessing) {
    tip = (
      <>
        <Critter p={target} />
        <p>Tap the card you think {opp} has.</p>
      </>
    );
  } else if (one && (pending || left === 1)) {
    tip = <p>{left === 1 ? 'One card left. Go on, guess it!' : 'Think you know? You can still guess. Wrong, and you miss a turn.'}</p>;
  } else if (pending) {
    tip = <p>{left === 1 ? 'One card left. End your turn, then guess it on your next one.' : 'Tap a stamped card to undo it before you lock.'}</p>;
  } else {
    tip = (
      <>
        <p>Ask {opp} a yes/no question.</p>
        {here && (
          <PeekButton
            className={`answerer p${target}`}
            secretName={getItem(s.categoryId, s.secrets[target]).name}
            label={`${opp}: hold to peek`}
            owner={`${opp}’s secret`}
            ariaLabel={`${opp}: hold to peek at your secret. ${s.count > 2 ? 'Everyone else' : nameOf(s, p)}, look away.`}
          />
        )}
      </>
    );
  }

  return (
    <>
    {help && (
      <FirstTurn
        asks={opp}
        categoryId={s.categoryId}
        onClose={() => {
          if (!here || s.turn === s.count) helped();
          setHelp(false);
        }}
      />
    )}
    <div className={cx('screen rays turn', guessing && 'guessing')} ref={main}>
      <header className="turnbar">
        {limit > 0 ? <TimerRing p={p} seconds={limit} elapsed={elapsed} onUp={timeUp} onSecond={second} /> : <Critter p={p} className="alone" />}
        <div className="grow">
          <h1>
            <FitName className="name" text={nameOf(s, p)} maxLines={1} min={10} oneLineFloor={0.35} />
          </h1>
          <span>
            {left} left, turn {s.turn}
          </span>
        </div>
        {tools}
      </header>
      {s.sheet ? (
        <Confirm s={s} send={send} elapsed={elapsed} />
      ) : (
        <>
          <div className="controls">
            <div className="seg" role="group" aria-label="What to do this turn">
              <button type="button" aria-pressed={!guessing} onClick={() => send({ type: 'SET_MODE', mode: 'elim' })}>
                <Icon of={Stamp} /> Rule out
              </button>
              <button type="button" className="hot" aria-pressed={guessing} disabled={pending > 0 && !one} onClick={() => send({ type: 'SET_MODE', mode: 'guess' })}>
                <Icon of={pending && !one ? Lock : Crosshair} /> {pending && !one ? 'Guess next turn' : 'Guess'}
              </button>
            </div>
            <div className={cx('tip', opp.length > 8 && 'long')}>{note ?? tip}</div>
          </div>
          <div className="fill board" style={{ '--rows': Math.ceil(getCategory(s.categoryId).items.length / 3) }} ref={board} onScroll={(e) => (scrolled.current = e.currentTarget.scrollTop)}>
            {getCategory(s.categoryId).items.map(({ id, name }) => {
              const locked = b.locked.includes(id);
              const out = b.pending.includes(id);
              const wrong = b.wrong.includes(id);
              return (
                <BoardCard
                  key={id}
                  id={id}
                  name={name}
                  look={locked ? 'locked' : out ? 'out' : ''}
                  wrong={wrong}
                  just={s.justId === id}
                  disabled={locked || (guessing && out)}
                  send={send}
                />
              );
            })}
          </div>
          <div className="foot">
            {guessing ? (
              <button type="button" className="btn tall" onClick={() => send({ type: 'SET_MODE', mode: 'elim' })}>
                <Icon of={Stamp} /> Back to ruling out
              </button>
            ) : (
              <button type="button" className="btn big" disabled={!ready} onClick={() => send({ type: 'END_TURN', ms: elapsed() })}>
                <Icon of={Lock} /> {pending ? `Lock ${pending} and end turn` : 'End turn'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
    </>
  );
}
