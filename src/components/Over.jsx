import { useEffect } from 'react';
import { ArrowCounterClockwise, Cards, SquaresFour } from '@phosphor-icons/react';
import { getCategory, getItem } from '../data/categories.js';
import { duelOf, isAllOnOne, limitOf, midMatch } from '../game/engine.js';
import { cx, nameOf, playersOf, plural } from './shared.jsx';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import FitName from './FitName.jsx';
import Icon from './Icon.jsx';
import { Points } from './Handoff.jsx';
import ShareButton from './ShareButton.jsx';

const FLIP_START = 0.5; // seconds after the screen lands
const FLIP_GAP = 0.2;

/** x and y in % of the burst area, turn in degrees, colour, and round or not. */
const CONFETTI = [
  [11, 48, 28, 'mint'], [23, 24, -20, 'orange'], [17, 76, 0, 'coral', 1], [6, 90, -35, 'pink'], [30, 56, 50, 'white'], [41, 17, 0, 'pink', 1],
  [59, 13, -30, 'mint'], [76, 55, 24, 'orange'], [85, 76, 0, 'mint', 1], [94, 51, -24, 'coral'], [95, 87, 38, 'white'], [68, 32, 0, 'coral', 1],
];

function Stats({ s }) {
  const turns = Math.max(1, Math.ceil(s.turn / s.count));
  const wrong = s.misses ?? 0;
  const items = [
    [turns, turns === 1 ? 'turn each' : 'turns each'],
    [wrong, wrong === 1 ? 'wrong guess' : 'wrong guesses'],
  ];
  if (limitOf(s) > 0 && s.fastest) items.push([`${Math.max(1, Math.round(s.fastest.ms / 1000))}s`, `fastest, ${nameOf(s, s.fastest.p)}`]);
  return (
    <ul className="stats">
      {items.map(([n, label]) => (
        <li key={label}>
          <b>{n}</b> <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** All against one: level on points, but fewer wrong guesses. */
const winsOnGuesses = (s) => s.points.filter((n) => n === s.points[s.winner]).length > 1;

/** `children` replace the buttons, for a game in a room. */
export default function Over({ s, send, onRematch, onNextRound, tools, children }) {
  const w = s.winner;
  const solved = s.reason === 'solved';
  const players = playersOf(s);
  const one = isAllOnOne(s);
  const guessed = one ? (solved ? s.round : -1) : solved ? s.secrets.indexOf(s.lastAccused) : -1; // whose card was guessed to win
  const outs = players.filter((p) => !s.alive[p]).map((p) => nameOf(s, p));
  const winner = nameOf(s, w);
  const match = duelOf(s) === 'bo3';
  const more = midMatch(s); // a round is won, the match isn't yet
  const nextUp = one ? s.round + 2 : s.rounds[0] + s.rounds[1] + 1;
  // All against one: the secrets of the rounds to come stay secret.
  const shown = one && more ? [s.round] : players;
  const title = s.tied ? 'It’s a tie!' : more ? `${winner} wins round ${nextUp - 1}!` : `${winner} wins!`;
  const tally = match ? s.rounds : s.scores;

  let line;
  if (one) {
    const item = getItem(s.categoryId, s.secrets[s.round]).name;
    const what = solved ? `The secret was ${item}.` : `Nobody guessed ${item}.`;
    const names = s.tied?.map((p) => nameOf(s, p));
    line = more ? what : `${what}\n${names ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)} share the win.` : `${winner} has the most points${winsOnGuesses(s) ? ' and the fewest wrong guesses' : ''}.`}`;
  } else if (solved) {
    const item = getItem(s.categoryId, s.lastAccused)?.name ?? '';
    line = `${winner} guessed ${item}${s.count > 2 && s.rules === 'last' ? '\nand is the last one standing.' : '.'}`;
  } else if (s.reason === 'left') {
    line = `${nameOf(s, s.knockouts.at(-1).out)} left, so ${winner} is the last one in.`;
  } else if (s.reason === 'time') {
    line = `Time’s up! ${nameOf(s, 1 - w)}’s clock ran out.`;
  } else {
    const loser = s.knockouts.length ? s.knockouts[s.knockouts.length - 1].out : 1 - w;
    line = `Out of cards! ${nameOf(s, loser)} had none left to guess${outs.length > 1 ? `,\nso ${winner} is the last one standing.` : '.'}`;
  }

  // The cards turn over one by one, the guessed one last, with a soft flap for each.
  const order = [...shown.filter((p) => p !== guessed), ...(guessed >= 0 ? [guessed] : [])];
  const delay = (p) => FLIP_START + order.indexOf(p) * FLIP_GAP;
  useEffect(() => {
    const ts = order.map((p) => setTimeout(() => play('cardflip'), (delay(p) + 0.15) * 1000));
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="screen rays over">
      <div className="topbar">
        <span className="grow" />
        {tools}
      </div>
      <div className="fill">
        <div className="confetti" aria-hidden="true">
          {CONFETTI.map(([x, y, r, color, round], i) => (
            <i key={i} className={cx(color, round && 'round')} style={{ left: `${x}%`, top: `${y}%`, '--r': `${r}deg`, '--dx': `${(50 - x) * 3}px`, '--dy': `${(70 - y) * 1.6}px` }} />
          ))}
        </div>
        {s.tied ? (
          <div className="tied">
            {s.tied.map((p) => (
              <Critter key={p} p={p} />
            ))}
          </div>
        ) : (
          <Critter p={w} />
        )}
        <h1>
          <FitName className="fit" text={title} maxLines={2} min={24} oneLineFloor={0.55} />
        </h1>
        <p className="line">{line}</p>
        {one && !more && <Points s={s} />}
        <ul className={cx('secrets', shown.length === 1 && 'single', shown.length === 2 && 'both')} aria-label={shown.length === 1 ? 'The secret' : 'Everyone’s secrets'}>
          {shown.map((p) => (
            <li key={p} className={p === guessed ? 'hot' : ''} style={{ '--d': `${delay(p)}s` }}>
              <Critter p={p} />
              <span className="two">
                <FitName text={`${nameOf(s, p)}${p === guessed ? ', guessed!' : ''}`} maxLines={2} min={11} oneLineFloor={0.78} />
                <b>{getItem(s.categoryId, s.secrets[p])?.name}</b>
              </span>
            </li>
          ))}
        </ul>
        {one && more && <Points s={s} />}
        {!(one && more) && (
        <section className="wins">
          <h2 id="wins">{match ? (more ? 'Rounds won. Two wins it' : 'Rounds won') : 'Wins so far'}</h2>
          <ul aria-labelledby="wins">
            {players.map((p) => (
              <li key={p}>
                <Critter p={p} />
                <span aria-hidden="true">{tally[p]}</span>
                <span className="sr-only">{`${nameOf(s, p)}, ${plural(tally[p], match ? 'round' : 'win')}`}</span>
              </li>
            ))}
          </ul>
        </section>
        )}
        {s.count > 2 && s.knockouts.length > 0 && (
          <ol className="story" aria-label="How it went">
            {s.knockouts.map((k) => (
              <li key={k.out}>
                <b>Turn {k.turn}</b>
                <span>{k.how === 'cracked' ? `${nameOf(s, k.by)} knocked out ${nameOf(s, k.out)}` : `${nameOf(s, k.out)} ${k.how === 'left' ? 'left' : 'ran out of cards'}`}</span>
              </li>
            ))}
          </ol>
        )}
        {!one && <Stats s={s} />}
      </div>
      {children ? (
        <div className="foot">{children}</div>
      ) : more ? (
        <div className="foot">
          <button type="button" className="btn big" onClick={onNextRound}>
            <Icon of={Cards} /> Deal round {nextUp}
          </button>
        </div>
      ) : (
      <div className="foot">
        <button type="button" className="btn big" aria-label={`Rematch, ${getCategory(s.categoryId).name}`} onClick={onRematch}>
          <Icon of={ArrowCounterClockwise} /> Rematch
        </button>
        <div className="pair">
          <button type="button" className="btn" onClick={() => send({ type: 'NEW_CATEGORY' })}>
            <Icon of={SquaresFour} /> New category
          </button>
          <ShareButton where="over">Share</ShareButton>
        </div>
      </div>
      )}
    </div>
  );
}
