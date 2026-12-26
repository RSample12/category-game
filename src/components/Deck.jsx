import { memo, useLayoutEffect, useRef } from 'react';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const SIDE_ICON = 46; // px, the picture on a card at the side

const Card = memo(function Card({ c, on }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-label={c.name} tabIndex={on ? 0 : -1}>
      <span className={cx('face', c.themes[0])}>
        <span className="art">
          <Icon of={CATEGORY_ICONS[c.id]} />
        </span>
        <b className={cx(c.name.length > 15 && 'long')}>{c.name}</b>
      </span>
    </button>
  );
});

/**
 * The categories as a row of cards to swipe through. The one in the middle is the chosen one, always,
 * even mid-swipe, so the Play button never names a card you can't see.
 * It moves to `chosen` by itself when that changes from outside (Surprise me).
 * How a card looks follows the finger: --d is how far it is from the middle, from -1 to 1, and the CSS
 * works out its size, colour and where its picture sits from that. Nothing switches halfway.
 */
export default function Deck({ cards, chosen, choose, onPlay }) {
  const row = useRef(null);
  const at = cards.findIndex((c) => c.id === chosen);
  const middle = useRef(null); // the card in the middle, or the one the row is on its way to
  const going = useRef(false); // moving by itself: the cards it passes are not choices

  const xOf = (i) => {
    // From the first card to the last, because a card can be 212.4px wide and offsetLeft is whole.
    // Not getBoundingClientRect: that changes while the opening animation scales the screen.
    const { firstChild: a, lastChild: z } = row.current;
    return (i * (z.offsetLeft - a.offsetLeft)) / (cards.length - 1);
  };
  const paint = () => {
    let pos = row.current.scrollLeft / xOf(1);
    if (Math.abs(pos - Math.round(pos)) < 0.01) pos = Math.round(pos); // browsers stop on whole pixels
    [...row.current.children].forEach((card, i) => {
      const d = Math.max(-1, Math.min(1, i - pos)).toFixed(3);
      if (card.dataset.d === d) return;
      card.dataset.d = d;
      card.style.setProperty('--d', d);
      card.style.setProperty('--a', Math.abs(d));
    });
  };
  // The picture's way from the middle of the art to the middle of the card, and its size there.
  useLayoutEffect(() => {
    const measure = () => {
      for (const card of row.current.children) {
        const [art, name] = card.firstChild.children;
        card.style.setProperty('--y', `${name.offsetHeight / 2}px`);
        card.style.setProperty('--s', SIDE_ICON / Math.min(92, art.clientHeight * 0.76));
      }
      paint();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row.current);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (at === middle.current) return;
    const first = middle.current === null;
    const calm = first || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    middle.current = at;
    going.current = !calm;
    row.current.scrollTo({ left: xOf(at), behavior: calm ? 'instant' : 'smooth' });
    paint();
  }, [at]);

  const onScroll = () => {
    paint();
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
  const onClick = (e) => {
    const i = [...row.current.children].indexOf(e.target.closest('button'));
    if (i === at) onPlay();
    else if (i >= 0) choose(cards[i].id);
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
    <div className="deck" role="radiogroup" aria-label="Category" ref={row} onScroll={onScroll} onClick={onClick} onTouchStart={letGo} onWheel={letGo} onKeyDown={onKeyDown}>
      {cards.map((c, i) => (
        <Card key={c.id} c={c} on={i === at} />
      ))}
    </div>
  );
}
