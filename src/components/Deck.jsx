import { useLayoutEffect, useRef } from 'react';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * The categories as a row of cards to swipe through. The one in the middle is the chosen one, always,
 * even mid-swipe, so the Play button never names a card you can't see.
 * It moves to `chosen` by itself when that changes from outside (Surprise me).
 */
export default function Deck({ cards, chosen, choose, onPlay }) {
  const row = useRef(null);
  const at = cards.findIndex((c) => c.id === chosen);
  const middle = useRef(null); // the card in the middle, or the one the row is on its way to
  const going = useRef(false); // moving by itself: the cards it passes are not choices

  const xOf = (i) => {
    const [a, b] = row.current.children;
    return i * (b.offsetLeft - a.offsetLeft);
  };
  useLayoutEffect(() => {
    if (at === middle.current) return;
    const first = middle.current === null;
    const calm = first || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    middle.current = at;
    going.current = !calm;
    row.current.scrollTo({ left: xOf(at), behavior: calm ? 'instant' : 'smooth' });
  }, [at]);

  const onScroll = () => {
    const now = Math.min(cards.length - 1, Math.max(0, Math.round(row.current.scrollLeft / xOf(1))));
    if (now === middle.current) going.current = false;
    else if (!going.current) {
      middle.current = now;
      choose(cards[now].id);
    }
  };
  const letGo = () => {
    going.current = false;
  };
  const onKeyDown = (e) => {
    const next = cards[at + STEP[e.key]];
    if (!STEP[e.key]) return;
    e.preventDefault();
    if (!next) return;
    choose(next.id);
    row.current.children[at + STEP[e.key]].focus({ preventScroll: true });
  };

  return (
    <div className="deck" role="radiogroup" aria-label="Category" ref={row} onScroll={onScroll} onTouchStart={letGo} onWheel={letGo} onKeyDown={onKeyDown}>
      {cards.map((c, i) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={i === at}
          aria-label={c.name}
          tabIndex={i === at ? 0 : -1}
          className={cx(i < at && 'before', i > at && 'after')}
          onClick={() => (i === at ? onPlay() : choose(c.id))}
        >
          <span className={cx('face', c.themes[0])}>
            <span className="art">
              <Icon of={CATEGORY_ICONS[c.id]} />
            </span>
            <b className={cx(c.name.length > 15 && 'long')}>{c.name}</b>
            <span className="blurb">{c.blurb}</span>
            <Icon of={CATEGORY_ICONS[c.id]} className="mark" />
          </span>
        </button>
      ))}
    </div>
  );
}
