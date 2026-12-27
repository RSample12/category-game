import { memo, useLayoutEffect, useRef } from 'react';
import { Heart } from '@phosphor-icons/react';
import { iconOf } from '../data/categoryIcons.js';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const SIDE_ICON = 46; // px, the picture on a card at the side

const Card = memo(function Card({ c, on, kept }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-label={c.name} tabIndex={on ? 0 : -1}>
      <span className={cx('face', c.themes[0])}>
        <span className="art">
          <Icon of={iconOf(c)} />
        </span>
        <b className={cx(c.name.length > 15 && 'long')}>{c.name}</b>
        {kept && (
          <i className="kept">
            <Heart weight="fill" aria-hidden="true" />
          </i>
        )}
      </span>
    </button>
  );
});

/**
 * The categories as a row of cards to swipe through. The one in the middle is the chosen one, always,
 * even mid-swipe, so the play buttons never mean a card you can't see. Tapping it opens it.
 * It moves to `chosen` by itself when that changes from outside (Surprise me).
 * The first `kept` cards are the player's own and saved ones, and wear a heart.
 * How a card looks follows the finger: --d is how far it is from the middle, from -1 to 1, and the CSS
 * works out its size, colour and where its picture sits from that. Nothing switches halfway.
 */
export default function Deck({ cards, kept, chosen, choose, onOpen }) {
  const row = useRef(null);
  const at = cards.findIndex((c) => c.id === chosen);
  const middle = useRef(null); // the card in the middle, or the one the row is on its way to
  const shown = useRef(null); // the cards it was last placed for
  const going = useRef(false); // moving by itself: the cards it passes are not choices

  const step = useRef(0); // px from one card to the next. Measured once per size: doing it on every scroll event is slow

  /** Tells each card how far it is from the middle. Returns which card the middle is at, in between included. */
  const paint = () => {
    let pos = row.current.scrollLeft / step.current;
    if (Math.abs(pos - Math.round(pos)) < 0.01) pos = Math.round(pos); // browsers stop on whole pixels
    [...row.current.children].forEach((card, i) => {
      const d = Math.max(-1, Math.min(1, i - pos)).toFixed(3);
      if (card.dataset.d === d) return;
      card.dataset.d = d;
      card.style.setProperty('--d', d);
      card.style.setProperty('--a', Math.abs(d));
    });
    return pos;
  };
  // The picture's way from the middle of the art to the middle of the card, and its size there.
  useLayoutEffect(() => {
    const measure = () => {
      const all = [...row.current.children];
      // From the first card to the last: a card can be 212.4px wide, and offsetLeft is whole.
      step.current = (all.at(-1).offsetLeft - all[0].offsetLeft) / (all.length - 1);
      // Read every card before changing any. One at a time, the browser would lay the page out again for each.
      const sizes = all.map((card) => {
        const [art, name] = card.firstChild.children;
        return { y: name.offsetHeight / 2, s: SIDE_ICON / Math.min(92, art.clientHeight * 0.76) };
      });
      all.forEach((card, i) => {
        card.style.setProperty('--y', `${sizes[i].y}px`);
        card.style.setProperty('--s', sizes[i].s);
      });
      paint();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row.current);
    return () => watch.disconnect();
  }, [cards]);

  useLayoutEffect(() => {
    if (at === middle.current && shown.current === cards) return;
    const moved = shown.current !== cards; // the first time, or cards came and went: nothing to slide past
    shown.current = cards;
    const calm = moved || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    middle.current = at;
    going.current = !calm;
    row.current.scrollTo({ left: at * step.current, behavior: calm ? 'instant' : 'smooth' });
    paint();
  }, [at, cards]);

  const onScroll = () => {
    const now = Math.min(cards.length - 1, Math.max(0, Math.round(paint())));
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
    if (i === at) onOpen();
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
        <Card key={c.id} c={c} on={i === at} kept={i < kept} />
      ))}
    </div>
  );
}
