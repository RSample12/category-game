import { useEffect, useRef } from 'react';
import { CaretLeft } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import Icon from './Icon.jsx';
import { cx, wordSize } from './shared.jsx';
import { HeartButton } from './Yours.jsx';

/**
 * Every card in a category, over the screen it was opened from. `children` are the buttons under them.
 * One of the game's can be saved with its heart. `covered` while something lies over it.
 */
export default function Inside({ id, onBack, covered, children }) {
  const category = getCategory(id);
  const { name, items, themes, own, from } = category;
  const top = useRef(null);
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    const opener = document.activeElement;
    top.current.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && back.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // the screen behind is still inert while this one is being taken away
      requestAnimationFrame(() => document.activeElement === document.body && opener?.focus?.({ preventScroll: true }));
    };
  }, []);
  return (
    <div className="screen panel inside" role="dialog" aria-modal="true" aria-labelledby="inside" tabIndex={-1} ref={(el) => { top.current = el; if (el) el.inert = !!covered; }}>
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <span className={cx('tile', themes[0])}>
          <Icon of={iconOf(category)} />
        </span>
        <div className="two">
          <h1 id="inside" className={cx(name.length > 13 && 'long')}>{name}</h1>
          <span>{items.length} cards{from && `, from ${from}`}</span>
        </div>
        {!own && <HeartButton id={id} name={name} />}
      </header>
      <ul className="fill board" style={{ '--rows': 7 }}>
        {items.map((i) => (
          <li key={i.id} className={cx('card', wordSize(i.name))}>
            {i.name}
          </li>
        ))}
      </ul>
      <div className="foot dark">{children}</div>
    </div>
  );
}
