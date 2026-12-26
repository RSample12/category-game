import { useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, BookOpen, CaretRight, DeviceMobile, Shuffle, SignIn, UsersThree } from '@phosphor-icons/react';
import { A_TO_Z, CATEGORIES, getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import { play } from '../lib/sound.js';
import { usePull } from '../lib/usePull.js';
import Critter from './Critter.jsx';
import Deck from './Deck.jsx';
import Icon from './Icon.jsx';
import Inside from './Inside.jsx';
import { cx } from './shared.jsx';
import { SoundButton } from './TopButtons.jsx';
import Picker from './Picker.jsx';
import Players from './Players.jsx';

/** Any category but the one already chosen. */
function surprise(currentId) {
  const others = CATEGORIES.filter((c) => c.id !== currentId);
  return others[Math.floor(Math.random() * others.length)].id;
}

/** The game's name, one letter to a card. With `.hello` on the screen the "e" in Deck turns over from a "?". */
function Title() {
  return (
    <h1 aria-label="Guess Deck">
      {['Guess', 'Deck'].map((word) => (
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

/** The two ways to play. The same buttons under the deck and under a category's cards. */
function Ways({ name, onPhone, onOnline }) {
  return (
    <div className="pair">
      <button type="button" className="btn big" aria-label={`One phone, play ${name}`} onClick={onPhone}>
        <Icon of={DeviceMobile} /> One phone
      </button>
      <button type="button" className="btn big mint" aria-label={`Online, play ${name}`} onClick={onOnline}>
        <Icon of={UsersThree} /> Online
      </button>
    </div>
  );
}

function Home({ s, choose, open, ways, onInside, onRules, onRematch, onJoin }) {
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
          <span className="grow">2–4 players</span>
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
          <button type="button" className="square" aria-label="Surprise me" onClick={() => choose(surprise(s.categoryId))}>
            <Icon of={Shuffle} />
          </button>
          <button type="button" className="btn all" aria-label="See all categories" onClick={() => open('list')}>
            See all
            <CaretRight className="icon" weight="bold" aria-hidden="true" />
          </button>
        </div>
        <Deck cards={A_TO_Z} chosen={s.categoryId} choose={choose} onOpen={onInside} />
      </section>
      <div className="foot dark">
        {ways}
        <div className="quiet">
          {s.last && (
            <button type="button" aria-label={`Rematch at ${getCategory(s.last.categoryId).name}`} onClick={onRematch}>
              <ArrowCounterClockwise className="icon" weight="bold" aria-hidden="true" /> Rematch
            </button>
          )}
          <button type="button" onClick={onJoin}>
            <Icon of={SignIn} /> Join a room
          </button>
        </div>
      </div>
    </div>
  );
}

/** Everything before the deal: home, the category list and who's playing. */
export default function Setup({ s, send, onDeal, onRules, onRematch, onOnline, onJoin }) {
  const [inside, setInside] = useState(false); // looking at the chosen category's cards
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
    setInside(false);
  };
  const back = (to = 'home') => {
    play('close');
    setView(to);
  };
  const choose = (id) => send({ type: 'SET_CATEGORY', id });

  const look = () => {
    play('open');
    setInside(true);
  };
  const ways = <Ways name={getCategory(s.categoryId).name} onPhone={() => open('players')} onOnline={onOnline} />;

  let screen;
  if (view === 'list') screen = <Picker s={s} choose={choose} surprise={() => surprise(s.categoryId)} onBack={() => back()} onOpen={look} />;
  else if (view === 'players') screen = <Players s={s} send={send} onBack={() => back(from)} onDeal={onDeal} />;
  else screen = <Home s={s} choose={choose} open={open} ways={ways} onInside={look} onRules={onRules} onRematch={onRematch} onJoin={onJoin} />;
  return (
    <>
      <div
        ref={(el) => {
          ref.current = el;
          if (el) el.inert = inside; // React 18 drops the attribute
        }}
        tabIndex={-1}
        className="view"
      >
        {screen}
      </div>
      {inside && (
        <Inside
          id={s.categoryId}
          onBack={() => {
            play('close');
            setInside(false);
          }}
        >
          {ways}
        </Inside>
      )}
    </>
  );
}
