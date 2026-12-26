import { useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, BookOpen, CaretRight, Shuffle } from '@phosphor-icons/react';
import { A_TO_Z, CATEGORIES, getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import { play } from '../lib/sound.js';
import { usePull } from '../lib/usePull.js';
import Critter from './Critter.jsx';
import Deck from './Deck.jsx';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';
import { SoundButton } from './TopButtons.jsx';
import Picker from './Picker.jsx';
import Players from './Players.jsx';

/** Any category but the one already chosen. */
function surprise(currentId) {
  const others = CATEGORIES.filter((c) => c.id !== currentId);
  return others[Math.floor(Math.random() * others.length)].id;
}

/** The game's name, one letter to a card. With `.hello` on the screen the "o" turns over from a "?". */
function Title() {
  return (
    <h1 aria-label="Guesswork">
      {['Guess', 'work'].map((word) => (
        <span key={word} aria-hidden="true">
          {[...word].map((letter, i) => (
            <i key={i}>{letter}</i>
          ))}
        </span>
      ))}
    </h1>
  );
}

let greeted = false; // the Critters say hello once per page load, so again after every refresh

function Home({ s, choose, open, onRules, onRematch }) {
  const [hello] = useState(!greeted);
  const screen = useRef(null);
  usePull(screen);
  useEffect(() => {
    greeted = true;
  }, []);
  return (
    <div className={cx('screen rays home', hello && 'hello')} ref={screen}>
      <header className="hero">
        <div className="topbar">
          <span className="grow">2–4 players, one phone</span>
          <button type="button" className="square" aria-label="How to play" onClick={onRules}>
            <Icon of={BookOpen} />
          </button>
          <SoundButton />
        </div>
        <Title />
        <p>Everyone’s got a secret. Guess theirs first.</p>
        <div className="lineup" aria-hidden="true">
          {[0, 1, 2, 3].map((p) => (
            <Critter key={p} p={p} />
          ))}
        </div>
      </header>
      <section className="fill sheet">
        <div className="ask">
          <h2>Swipe to pick</h2>
          <button type="button" className="btn all" aria-label="See all categories" onClick={() => open('list')}>
            See all
            <CaretRight className="icon" weight="bold" aria-hidden="true" />
          </button>
        </div>
        <div className="deck-area">
          <Deck cards={A_TO_Z} chosen={s.categoryId} choose={choose} onPlay={() => open('players')} />
          <button type="button" className="mixer" aria-label="Surprise me" onClick={() => choose(surprise(s.categoryId))}>
            <Icon of={Shuffle} />
          </button>
        </div>
      </section>
      <div className="foot dark">
        <button type="button" className="btn big" onClick={() => open('players')}>
          Play {getCategory(s.categoryId).name}
        </button>
        {s.last && (
          <button type="button" className="rematch" onClick={onRematch}>
            <ArrowCounterClockwise className="icon" weight="bold" aria-hidden="true" />
            Rematch at {getCategory(s.last.categoryId).name}
          </button>
        )}
      </div>
    </div>
  );
}

/** Everything before the deal: home, the category list and who's playing. */
export default function Setup({ s, send, onDeal, onRules, onRematch }) {
  const [view, setView] = useState('home');
  const [from, setFrom] = useState('home'); // where "Who's playing?" goes back to
  const ref = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else ref.current?.focus({ preventScroll: true });
  }, [view]);

  const open = (next) => {
    play('open');
    if (next === 'players') setFrom(view);
    setView(next);
  };
  const back = (to = 'home') => {
    play('close');
    setView(to);
  };
  const choose = (id) => send({ type: 'SET_CATEGORY', id });

  let screen;
  if (view === 'list') screen = <Picker s={s} choose={choose} surprise={() => surprise(s.categoryId)} onBack={() => back()} onPlay={() => open('players')} />;
  else if (view === 'players') screen = <Players s={s} send={send} onBack={() => back(from)} onDeal={onDeal} />;
  else screen = <Home s={s} choose={choose} open={open} onRules={onRules} onRematch={onRematch} />;
  return (
    <div ref={ref} tabIndex={-1} className="view">
      {screen}
    </div>
  );
}
