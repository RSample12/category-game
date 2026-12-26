import { useState } from 'react';
import { Heart, PencilSimple, Plus } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { MIN_CARDS, isPlayable } from '../data/own.js';
import { toggleSaved, useYours } from '../lib/yours.js';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import { cx, plural } from './shared.jsx';

export function HeartButton({ id, name, className = 'square' }) {
  const on = useYours().saved.includes(id);
  return (
    <button
      type="button"
      className={cx(className, 'heart', on && 'on')}
      aria-pressed={on}
      aria-label={`Save ${name}`}
      onClick={() => {
        play(on ? 'undo' : 'select');
        toggleSaved(id);
      }}
    >
      <Heart className="icon" weight={on ? 'fill' : 'duotone'} aria-hidden="true" />
    </button>
  );
}

const Row = ({ color, icon, name, note, onClick, children }) => (
  <li className="row">
    <button type="button" className="grow" onClick={onClick}>
      <span className={cx('tile', color)}>
        <Icon of={icon} />
      </span>
      <span className="two">
        <b>{name}</b>
        <span>{note}</span>
      </span>
    </button>
    {children}
  </li>
);

/** Categories made on this phone, and the ones saved with a heart. `onMake` is absent while in a room. */
export default function Yours({ open, onMake }) {
  const { made, saved } = useYours();
  // One you unsave stays, with an empty heart, until you leave: a slip is easy to take back.
  const [listed] = useState(saved);
  const mine = onMake ? made : made.filter(isPlayable);
  return (
    <>
      {onMake && (
        <button type="button" className="btn tall mint" onClick={() => onMake(null)}>
          <Plus className="icon" weight="bold" aria-hidden="true" /> Make a category
        </button>
      )}
      <h2>Made by you</h2>
      {mine.length === 0 ? (
        <div className="blank">
          <Critter p={3} />
          <p>{onMake ? 'Nothing yet. How about your family, your class or your favorite songs?' : 'Nothing to play yet. You can make a category from Home.'}</p>
        </div>
      ) : (
        <ul className="rows">
          {mine.map((own) => (
            <Row
              key={own.id}
              color={own.color}
              icon={iconOf(own)}
              name={own.name || 'No name yet'}
              note={isPlayable(own) ? plural(own.cards.length, 'card') : `Not finished. ${MIN_CARDS - own.cards.length} more to play it`}
              onClick={() => (isPlayable(own) ? open(own.id) : onMake(own.id))}
            >
              {onMake && (
                <button type="button" className="heart" aria-label={`Change ${own.name || 'this category'}`} onClick={() => onMake(own.id)}>
                  <Icon of={PencilSimple} />
                </button>
              )}
            </Row>
          ))}
        </ul>
      )}
      <h2>Saved</h2>
      {listed.length === 0 ? (
        <p>Open a category and tap its heart to keep it here.</p>
      ) : (
        <ul className="rows">
          {listed.map(getCategory).map((c) => (
            <Row key={c.id} color={c.themes[0]} icon={iconOf(c)} name={c.name} note={c.blurb} onClick={() => open(c.id)}>
              <HeartButton id={c.id} name={c.name} className="" />
            </Row>
          ))}
        </ul>
      )}
    </>
  );
}
