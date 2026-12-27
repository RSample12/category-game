import { useRef, useState } from 'react';
import { ArrowCounterClockwise, CaretDown, CaretLeft, CaretRight, Cards, Crown, Lightning, Sword, Timer, Trophy, UsersThree } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { carriedScores, duelOf, isAllOnOne, limitOf } from '../game/engine.js';
import Critter from './Critter.jsx';
import Icon, { Tick } from './Icon.jsx';
import { cx, nameOf, playersOf } from './shared.jsx';

/** Every way to play. Each has the icon and colour it keeps wherever it is named. */
const DUELS = [
  { id: 'duel', name: 'Duel', blurb: 'First right guess wins.', icon: Sword, color: 'mint' },
  { id: 'bo3', name: 'Best of 3', blurb: 'First to win two rounds.', icon: Trophy, color: 'yellow' },
  { id: 'speed', name: 'Speed duel', blurb: 'A clock each. Run out and you lose.', icon: Timer, color: 'pink' },
];
const RULES = [
  { id: 'last', name: 'Last one standing', blurb: 'Guess right to knock players out.', icon: Crown, color: 'mint' },
  { id: 'first', name: 'First to solve', blurb: 'The first right guess wins.', icon: Lightning, color: 'yellow' },
  { id: 'one', name: 'All against one', blurb: 'Race to guess one player’s secret.', icon: UsersThree, color: 'pink' },
];
const TIMERS = [
  { sec: 0, label: 'No limit', aria: 'No limit' },
  { sec: 30, label: '30', aria: '30 seconds' },
  { sec: 60, label: '60', aria: '60 seconds' },
  { sec: 90, label: '90', aria: '90 seconds' },
];
const CLOCKS = [2, 3, 5].map((m) => ({ sec: m * 60, label: `${m} min`, aria: `${m} minutes` }));

/** The modes for this many players: [all of them, the one picked, the action that picks]. */
const modesFor = (s) => (s.count === 2 ? [DUELS, s.duel, (duel) => ({ type: 'SET_DUEL', duel })] : [RULES, s.rules, (rules) => ({ type: 'SET_RULES', rules })]);
export const modeOf = (s) => {
  const [modes, picked] = modesFor(s);
  return modes.find((m) => m.id === picked);
};
/** What the clock is set to, in words. */
export const clockOf = (s) => (duelOf(s) === 'speed' ? `${s.clock / 60} minutes each` : s.timer ? `${s.timer} seconds a turn` : 'No time limit');

/** The clock, as one row that opens to its choices. A speed duel has its own: minutes for the whole game. */
export function Clock({ s, send }) {
  const [open, setOpen] = useState(false);
  const row = useRef(null);
  const speed = duelOf(s) === 'speed';
  const choices = speed ? CLOCKS : TIMERS;
  const now = choices.find((t) => t.sec === limitOf(s));
  const pick = (seconds) => {
    send({ type: speed ? 'SET_CLOCK' : 'SET_TIMER', seconds });
    setOpen(false);
    row.current.focus({ preventScroll: true });
  };
  return (
    <div className="clockrow">
      <button type="button" ref={row} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon of={Timer} />
        <span className="two">
          <span id="secs">{speed ? 'Time each, for the whole game' : 'Time per turn'}</span>
          <b>{now.aria}</b>
        </span>
        <CaretDown className="icon caret" weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div className="seg" role="radiogroup" aria-labelledby="secs" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
          {choices.map((t) => (
            <button key={t.sec} type="button" role="radio" aria-label={t.aria} aria-checked={t === now} onClick={() => pick(t.sec)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Modes({ s, send }) {
  const [modes, picked, set] = modesFor(s);
  return (
    <section>
      <h2 id="mode">Game mode</h2>
      <div className="modes" role="radiogroup" aria-labelledby="mode">
        {modes.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={picked === m.id} onClick={() => send(set(m.id))}>
            <span className={cx('tile', m.color)}>
              <Icon of={m.icon} />
            </span>
            <span className="two">
              <b>{m.name}</b>
              <span>{m.blurb}</span>
            </span>
            {picked === m.id && <Tick />}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Everything about a game but its category, on one page: who, which mode, and the clock. */
export default function Players({ s, send, onBack, onDeal }) {
  const players = playersOf(s);
  const ring = [...players, players[0]];
  const category = getCategory(s.categoryId);
  return (
    <div className="screen panel">
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>Set up</h1>
        <p className={cx('chip', category.themes[0])}>
          <Icon of={iconOf(category)} /> {category.name}
        </p>
      </header>
      <div className="fill list form">
        <div className="seg" role="radiogroup" aria-label="Number of players">
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" role="radio" aria-label={`${n} players`} aria-checked={s.count === n} onClick={() => send({ type: 'SET_PLAYERS', count: n })}>
              {n === s.count ? `${n} players` : n}
            </button>
          ))}
        </div>
        <div className="names">
          {players.map((p) => (
            <label key={p}>
              <Critter p={p} />
              <input
                className={s.names[p].length > 8 ? 'long' : ''}
                maxLength={14}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="done"
                aria-label={`Name of player ${p + 1}`}
                placeholder={`Player ${p + 1}`}
                value={s.names[p]}
                onChange={(e) => send({ type: 'SET_NAME', index: p, value: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </label>
          ))}
        </div>
        <Modes s={s} send={send} />
        <Clock key={s.count === 2 && s.duel === 'speed'} s={s} send={send} />
        {s.count > 2 && !isAllOnOne(s) && (
          <section>
            <h2>Who questions who</h2>
            <div className="ring" role="img" aria-label={players.map((p) => `${nameOf(s, p)} questions ${nameOf(s, ring[p + 1])}`).join(', ')}>
              {ring.map((p, i) => (
                <span key={i}>
                  {i > 0 && <Icon of={CaretRight} />}
                  <Critter p={p} />
                </span>
              ))}
            </div>
          </section>
        )}
        {carriedScores(s).some(Boolean) && (
          <button type="button" className="btn" onClick={() => send({ type: 'RESET_SCORE' })}>
            <Icon of={ArrowCounterClockwise} /> Set everyone’s wins to 0
          </button>
        )}
      </div>
      <div className="foot dark">
        <button type="button" className="btn big" onClick={onDeal}>
          <Icon of={Cards} /> {isAllOnOne(s) ? 'Deal the first secret' : `Deal ${s.count} cards`}
        </button>
      </div>
    </div>
  );
}
