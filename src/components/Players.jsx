import { carriedScores } from '../game/engine.js';
import { ArrowCounterClockwise, CaretLeft, CaretRight, Cards } from '@phosphor-icons/react';
import Critter from './Critter.jsx';
import Icon, { Tick } from './Icon.jsx';
import { nameOf, playersOf } from './shared.jsx';

const RULES = [
  { id: 'last', name: 'Last one standing', blurb: 'Guess right to knock players out.' },
  { id: 'first', name: 'First to solve', blurb: 'The first right guess wins.' },
];
const TIMERS = [
  { sec: 0, label: 'No limit', aria: 'No limit' },
  { sec: 30, label: '30', aria: '30 seconds' },
  { sec: 60, label: '60', aria: '60 seconds' },
  { sec: 90, label: '90', aria: '90 seconds' },
];

/** How many, their names, and for 3 or 4 players how it ends. */
export default function Players({ s, send, onBack, onDeal }) {
  const players = playersOf(s);
  const ring = [...players, players[0]];
  return (
    <div className="screen panel">
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>Who’s playing?</h1>
      </header>
      <div className="fill list form">
        <div className="seg" role="radiogroup" aria-label="Number of players">
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={s.count === n} onClick={() => send({ type: 'SET_PLAYERS', count: n })}>
              {n} players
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
        {s.count > 2 && (
          <>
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
            <section>
              <h2 id="ends">How it ends</h2>
              <div className="rules" role="radiogroup" aria-labelledby="ends">
                {RULES.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={s.rules === r.id} onClick={() => send({ type: 'SET_RULES', rules: r.id })}>
                    <span className="two">
                      <b>{r.name}</b>
                      <span>{r.blurb}</span>
                    </span>
                    {s.rules === r.id && <Tick />}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
        <section>
          <h2 id="secs">Seconds per turn</h2>
          <div className="seg" role="radiogroup" aria-labelledby="secs">
            {TIMERS.map((t) => (
              <button key={t.sec} type="button" role="radio" aria-label={t.aria} aria-checked={s.timer === t.sec} onClick={() => send({ type: 'SET_TIMER', seconds: t.sec })}>
                {t.label}
              </button>
            ))}
          </div>
        </section>
        {carriedScores(s).some(Boolean) && (
          <button type="button" className="btn" onClick={() => send({ type: 'RESET_SCORE' })}>
            <Icon of={ArrowCounterClockwise} /> Set everyone’s wins to 0
          </button>
        )}
      </div>
      <div className="foot dark">
        <button type="button" className="btn big" onClick={onDeal}>
          <Icon of={Cards} /> Deal {s.count} cards
        </button>
      </div>
    </div>
  );
}
