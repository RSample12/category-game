import { useEffect, useRef } from 'react';
import { CaretLeft } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import Icon from './Icon.jsx';
import { cx, wordSize } from './shared.jsx';

/** Every card in a category, over the screen it was opened from. `children` are the buttons under them. */
export default function Inside({ id, onBack, children }) {
  const { name, items, themes } = getCategory(id);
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
    <div className="screen panel inside" role="dialog" aria-modal="true" aria-labelledby="inside" tabIndex={-1} ref={top}>
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <span className={cx('tile', themes[0])}>
          <Icon of={CATEGORY_ICONS[id]} />
        </span>
        <div className="two">
          <h1 id="inside" className={cx(name.length > 13 && 'long')}>{name}</h1>
          <span>{items.length} cards</span>
        </div>
      </header>
      <ul className="fill board" style={{ '--rows': Math.ceil(items.length / 3) }}>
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
