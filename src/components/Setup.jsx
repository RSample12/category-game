import { useEffect, useRef, useState } from 'react';
import { BookOpen, Shuffle, SquaresFour } from '@phosphor-icons/react';
import { CATEGORIES, getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import { play } from '../lib/sound.js';
import { loadRecent } from '../lib/recent.js';
import { usePull } from '../lib/usePull.js';
import Critter from './Critter.jsx';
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

/** The game's name, one letter to a card. With `.hello` on the screen they deal in and flip over. */
function Title() {
  return (
    <h1 aria-label="Guesswork">
      {['Guess', 'work'].map((word, row) => (
        <span key={word} aria-hidden="true">
          {[...word].map((letter, i) => (
            <i key={i} style={{ '--i': row * 5 + i }}>
              {letter}
            </i>
          ))}
        </span>
      ))}
    </h1>
  );
}

let greeted = false; // the Critters say hello once per page load, so again after every refresh

function Home({ s, choose, open, onRules }) {
  const chosen = getCategory(s.categoryId);
  const [recent] = useState(loadRecent);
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
        <h2>Pick the lineup</h2>
        <button type="button" className="chosen" aria-label={`${chosen.name}. Change category`} onClick={() => open('list')}>
          <span className="tile">
            <Icon of={CATEGORY_ICONS[chosen.id]} />
          </span>
          <span className="two">
            <b>{chosen.name}</b>
            <span>{chosen.blurb}</span>
          </span>
        </button>
        <div className="pair">
          <button type="button" className="btn mint" onClick={() => open('list')}>
            <Icon of={SquaresFour} /> See all {CATEGORIES.length}
          </button>
          <button type="button" className="btn" onClick={() => choose(surprise(s.categoryId))}>
            <Icon of={Shuffle} /> Surprise me
          </button>
        </div>
        {recent.length > 0 && (
          <>
            <h3 id="recent">Played lately</h3>
            <div className="recent" role="group" aria-labelledby="recent">
              {recent.map((id) => (
                <button key={id} type="button" aria-pressed={id === s.categoryId} onClick={() => choose(id)}>
                  <Icon of={CATEGORY_ICONS[id]} />
                  {getCategory(id).name}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      <div className="foot dark">
        <button type="button" className="btn big" onClick={() => open('players')}>
          Play {chosen.name}
        </button>
      </div>
    </div>
  );
}

/** Everything before the deal: home, the category list and who's playing. */
export default function Setup({ s, send, onDeal, onRules }) {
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
  else screen = <Home s={s} choose={choose} open={open} onRules={onRules} />;
  return (
    <div ref={ref} tabIndex={-1} className="view">
      {screen}
    </div>
  );
}
