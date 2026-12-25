import { ArrowCounterClockwise, Crown, Play } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import { pickOfTheDay } from '../lib/pickOfTheDay.js';
import Critter from './Critter.jsx';
import FitName from './FitName.jsx';
import Icon from './Icon.jsx';
import { nameOf, playersOf, plural } from './shared.jsx';

/** Home's bottom card: who won last, everyone's wins and a rematch. */
export default function LastGame({ last, onRematch }) {
  const best = Math.max(...last.scores);
  const ahead = last.scores.filter((n) => n === best).length === 1 ? last.scores.indexOf(best) : -1; // nobody on a tie
  return (
    <section className="last" aria-label="Last game">
      <p>
        <b>{nameOf(last, last.winner)}</b> won {getCategory(last.categoryId).name}
      </p>
      <button type="button" className="btn mint" onClick={onRematch}>
        <Icon of={ArrowCounterClockwise} /> Rematch
      </button>
      <ul aria-label="Wins so far">
        {playersOf(last).map((p) => (
          <li key={p}>
            <span className="who" aria-hidden="true">
              <span className="head">
                {p === ahead && <Crown className="crown" weight="fill" />}
                <Critter p={p} />
              </span>
              <b>{last.scores[p]}</b>
            </span>
            <FitName className="nm" text={nameOf(last, p)} maxLines={1} min={10} oneLineFloor={0.6} />
            <span className="sr-only">{plural(last.scores[p], 'win')}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What that card shows until a first game has been finished. */
export function PickOfTheDay({ onTry }) {
  const pick = pickOfTheDay();
  return (
    <section className="last pick" aria-labelledby="pick">
      <h3 id="pick">Pick of the day</h3>
      <button type="button" className="btn mint" aria-label={`Try it: ${pick.name}`} onClick={() => onTry(pick.id)}>
        <Icon of={Play} /> Try it
      </button>
      <div className="what">
        <span className="tile">
          <Icon of={CATEGORY_ICONS[pick.id]} />
        </span>
        <span className="two">
          <b>{pick.name}</b>
          <span>{pick.blurb}</span>
        </span>
      </div>
    </section>
  );
}
