import { ArrowCounterClockwise, Crown } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import Critter from './Critter.jsx';
import { cx, nameOf, playersOf, plural } from './shared.jsx';

const Side = ({ last, p, first }) => (
  <span className={cx('side', last.scores[p] > 9 && 'long')}>
    <span className="head">
      {first && <Crown className="crown" weight="fill" />}
      <Critter p={p} />
    </span>
    <b>{last.scores[p]}</b>
  </span>
);

/** Home's bottom card: the two players with the most wins, and one big rematch button. */
export default function LastGame({ last, onRematch }) {
  // On a tie, whoever won the last game goes first and wears the crown.
  const [a, b] = playersOf(last).sort((x, y) => last.scores[y] - last.scores[x] || (y === last.winner) - (x === last.winner));
  const wins = (p) => `${nameOf(last, p)} ${plural(last.scores[p], 'win')}`;
  return (
    <button
      type="button"
      className={`last faceoff-card a${a} b${b}`}
      aria-label={`Rematch, ${getCategory(last.categoryId).name}. ${wins(a)}, ${wins(b)}.`}
      onClick={onRematch}
    >
      <Side last={last} p={a} first />
      <Side last={last} p={b} />
      <span className="again">
        <ArrowCounterClockwise weight="bold" />
        Rematch
      </span>
    </button>
  );
}

/** The same place until a first game has been finished. */
export function EmptyThrone() {
  return (
    <section className="last throne" aria-labelledby="throne">
      <span className="cushion" aria-hidden="true">
        <Crown className="crown" weight="fill" />
      </span>
      <div>
        <h3 id="throne">Nobody’s won yet</h3>
        <p>Play a game and claim the crown.</p>
      </div>
    </section>
  );
}
