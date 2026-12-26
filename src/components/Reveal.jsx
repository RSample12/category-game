import { Eye, EyeSlash } from '@phosphor-icons/react';
import { getCategory, getItem } from '../data/categories.js';
import { hunterOf, isAllOnOne, revealing } from '../game/engine.js';
import { nameOf, useSettled } from './shared.jsx';
import Critter from './Critter.jsx';
import FitName from './FitName.jsx';
import Icon from './Icon.jsx';

/**
 * Two private steps per player: "Hand it to" with a hidden card, then the secret itself.
 * Both share one layout, sized by screen height and never by the words, so nothing moves between taps.
 */
export default function Reveal({ s, send, tools }) {
  const p = revealing(s);
  const one = isAllOnOne(s);
  const last = one || p === s.count - 1;
  const showing = s.revealStep % 2 === 1;
  const name = nameOf(s, p);
  const ready = useSettled(s.revealStep);

  let note;
  if (!showing) {
    note = `${s.count > 2 ? `Everyone except ${name}` : nameOf(s, 1 - p)}, look away. ${name} is about to see their secret.`;
  } else if (one) {
    note = 'Remember it. Everyone will ask you about it. Hide it, then put the phone in the middle.';
  } else if (s.count > 2) {
    note = `Remember it. ${nameOf(s, hunterOf(s, p))} will ask you about it, and you’ll question ${nameOf(s, s.targets[p])}. You can peek again then.`;
  } else {
    note = `Remember it. ${nameOf(s, 1 - p)} will ask you about it. You can peek again then.`;
  }

  return (
    <div className="screen rays reveal">
      <div className="topbar">
        <span className="grow">
          {one ? 'Round' : 'Secret'} {p + 1} of {s.count}
        </span>
        {tools}
      </div>
      <div className="fill">
        <h1>
          <span>{showing ? 'Secret for' : 'Hand it to'}</span> <FitName className="name" text={name} maxLines={1} min={18} oneLineFloor={0.4} />
        </h1>
        <Critter p={p} />
        {showing ? (
          <div className="secret" key="face" role="img" aria-label={`Your secret is ${getItem(s.categoryId, s.secrets[p]).name}`}>
            <span>Your secret</span>
            <FitName text={getItem(s.categoryId, s.secrets[p]).name} maxLines={3} min={16} />
            <span>{getCategory(s.categoryId).name}</span>
          </div>
        ) : (
          <div className="secret back" key={`back-${p}`} aria-hidden="true">
            ?
          </div>
        )}
        <p>{note}</p>
      </div>
      <div className="foot">
        <button type="button" className="btn big" disabled={!ready} onClick={() => send({ type: 'REVEAL_NEXT' })}>
          <Icon of={showing ? EyeSlash : Eye} />
          {showing ? `Hide it${last ? '' : ' and pass'}` : 'Show my secret'}
        </button>
      </div>
    </div>
  );
}
