import { useState } from 'react';
import { Heart, PencilSimple, Plus } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { MIN_CARDS, isPlayable } from '../data/own.js';
import { useAccount } from '../lib/account.js';
import { keepMade, removeMade, toggleSaved, useYours } from '../lib/yours.js';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import { cx, plural } from './shared.jsx';

export function HeartButton({ id, name, className = 'square', toggle = toggleSaved }) {
  const { made, saved } = useYours();
  const on = saved.includes(id) || made.some((c) => c.id === id);
  return (
    <button
      type="button"
      className={cx(className, 'heart', on && 'on')}
      aria-pressed={on}
      aria-label={`Save ${name}`}
      onClick={() => {
        play(on ? 'undo' : 'select');
        toggle(id);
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

/** Categories you made, ones friends sent, and the ones saved with a heart. `onMake` and `onAccount` are absent in a room. */
export default function Yours({ open, onMake, onAccount }) {
  const { made: all, saved } = useYours();
  const made = all.filter((c) => !c.from);
  const me = useAccount();
  // One you unsave stays, with an empty heart, until you leave: a slip is easy to take back.
  const [first] = useState({ saved, friends: all.filter((c) => c.from) });
  const now = (was, is, idOf) => [...is.filter((x) => !was.some((w) => idOf(w) === idOf(x))), ...was.map((w) => is.find((x) => idOf(x) === idOf(w)) ?? w)];
  const listed = now(first.saved, saved, (id) => id);
  const friends = now(first.friends, all.filter((c) => c.from), (c) => c.id);
  const has = (id) => all.some((c) => c.id === id);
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
      {friends.length > 0 && (
        <>
          <h2>From friends</h2>
          <ul className="rows">
            {friends.map((own) => (
              <Row key={own.id} color={own.color} icon={iconOf(own)} name={own.name} note={`${plural(own.cards.length, 'card')}, from ${own.from}`} onClick={() => has(own.id) && open(own.id)}>
                <HeartButton id={own.id} name={own.name} className="" toggle={() => (has(own.id) ? removeMade(own.id) : keepMade(own))} />
              </Row>
            ))}
          </ul>
        </>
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
      {onAccount && (
        <div className="mine">
          {me && <Critter p={me.monster} />}
          <span className="two">
            <b>{me ? me.name || 'Signed in' : 'Only on this phone'}</b>
            <span>{me ? 'Kept in your account.' : 'Sign in to keep them safe.'}</span>
          </span>
          <button type="button" className="btn" onClick={() => onAccount(me ? 'me' : 'keep')}>{me ? 'Account' : 'Sign in'}</button>
        </div>
      )}
    </>
  );
}
