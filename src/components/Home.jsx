import { useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, BookOpen, CaretRight, Shuffle, User } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { useAccount } from '../lib/account.js';
import { FRIENDS, SOCIAL } from '../lib/features.js';
import { news, useCircle } from '../lib/friends.js';
import { usePull } from '../lib/usePull.js';
import { hasPlayed } from '../online/api.js';
import Critter from './Critter.jsx';
import Deck from './Deck.jsx';
import Icon from './Icon.jsx';
import { SoundButton } from './TopButtons.jsx';
import { cx } from './shared.jsx';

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

/** Drops in over the top of Home when a friend sent something, once, then goes. The dot stays. */
function Note({ onGift, onFriends }) {
  const { friends, gifts } = useCircle();
  const [note, setNote] = useState(null); // the gifts it's about
  useEffect(() => {
    if (!gifts.length) return;
    const fresh = news(gifts);
    if (fresh.length) setNote(fresh);
  }, [gifts]);
  useEffect(() => {
    const t = note && setTimeout(() => setNote(null), 8000);
    return () => clearTimeout(t);
  }, [note]);
  if (!note) return null;
  const from = friends.find((f) => f.key === note[0].key);
  const one = note.length === 1 && from;
  return (
    <div className="drop" role="status">
      {from && <span className="tile face-of"><Critter p={from.monster} /></span>}
      <span className="grow">{one ? `${from.name} sent you ${note[0].name}` : `${note.length} new categories from friends`}</span>
      <button type="button" className="btn mint" onClick={() => (one ? onGift(note[0].code) : onFriends())}>Open</button>
    </div>
  );
}

/** Your monster, or a way in. The dot: somebody sent something, or the owner has something to check. */
function AccountButton({ onFriends, onAccount }) {
  const me = useAccount();
  const waiting = useCircle().gifts.length > 0 || me?.reports > 0;
  return (
    <button type="button" className={cx('square', me && 'me')} aria-label={me ? `Friends and account${waiting ? ', something new' : ''}` : 'Sign in'} onClick={() => (me?.name ? onFriends() : onAccount('keep'))}>
      {me && waiting && <span className="dot" />}
      {me ? <Critter p={me.monster} /> : <Icon of={User} />}
    </button>
  );
}

/** The first screen: the title, the deck to swipe through, and `ways` to play the card in the middle. */
export default function Home({ s, deck, choose, surprise, open, ways, onInside, onRules, onRematch, onAccount, onGift }) {
  const [hello] = useState(!greeted);
  const screen = useRef(null);
  usePull(screen);
  useEffect(() => {
    greeted = true;
  }, []);
  return (
    <div className={cx('screen rays home', hello && 'hello')} ref={screen}>
      {FRIENDS && <Note onGift={onGift} onFriends={() => open('friends')} />}
      <header className="hero">
        <div className="topbar">
          <span className="grow">2–4 players</span>
          {SOCIAL && <AccountButton onFriends={() => open('friends')} onAccount={onAccount} />}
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
          <button type="button" className="square" aria-label="Surprise me" onClick={() => choose(surprise())}>
            <Icon of={Shuffle} />
          </button>
          <button type="button" className="btn all" aria-label="See all categories" onClick={() => open('list')}>
            See all
            <CaretRight className="icon" weight="bold" aria-hidden="true" />
          </button>
        </div>
        <Deck {...deck} chosen={s.categoryId} choose={choose} onOpen={onInside} />
      </section>
      <div className="foot dark">
        {ways}
        {/* The rules until a game has been finished, then a rematch of it. Nothing after only online ones: there's no game here to bring back. */}
        {s.last && getCategory(s.last.categoryId) ? (
          <button type="button" className="btn line" aria-label={`Rematch at ${getCategory(s.last.categoryId).name}`} onClick={onRematch}>
            <ArrowCounterClockwise className="icon" weight="bold" aria-hidden="true" /> Rematch
          </button>
        ) : !s.last && !hasPlayed() && (
          <button type="button" className="btn line" onClick={onRules}>
            <Icon of={BookOpen} /> How to play
          </button>
        )}
      </div>
    </div>
  );
}
