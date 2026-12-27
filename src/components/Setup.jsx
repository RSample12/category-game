import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowCounterClockwise, BookOpen, CaretRight, DeviceMobile, Flag, PencilSimple, ShareNetwork, Shuffle, User, SignIn, UsersThree } from '@phosphor-icons/react';
import { A_TO_Z, DEFAULT_CATEGORY_ID, getCategory } from '../data/categories.js';
import { play } from '../lib/sound.js';
import { usePull } from '../lib/usePull.js';
import Account from './Account.jsx';
import Critter from './Critter.jsx';
import Friends from './Friends.jsx';
import Deck from './Deck.jsx';
import Icon from './Icon.jsx';
import Inside from './Inside.jsx';
import Maker from './Maker.jsx';
import { cx } from './shared.jsx';
import { SoundButton } from './TopButtons.jsx';
import Picker from './Picker.jsx';
import Players from './Players.jsx';
import Report from './Report.jsx';
import Sheet from './Sheet.jsx';
import { isPlayable } from '../data/own.js';
import { useAccount } from '../lib/account.js';
import { COMMUNITY, SOCIAL } from '../lib/features.js';
import { news, useCircle } from '../lib/friends.js';
import { borrowIfNeeded, flag } from '../lib/community.js';
import { hasPlayed } from '../online/api.js';
import { getBorrowed, getMade, useYours } from '../lib/yours.js';

/** Any of these categories but the one just seen. */
function surprise(cards, currentId) {
  const others = cards.filter((c) => c.id !== currentId);
  return others[Math.floor(Math.random() * others.length)].id;
}

/** The deck on Home: what you made, what you saved, what you last played from the community, then everything else from A to Z. */
function useDeck() {
  const yours = useYours();
  return useMemo(() => {
    const { made, saved } = yours;
    const first = [...made.filter(isPlayable).map((c) => c.id), ...saved].map(getCategory);
    const others = getBorrowed().map((c) => getCategory(c.id)).filter((c) => !first.includes(c));
    return { cards: [...first, ...others, ...A_TO_Z.filter((c) => !first.includes(c))], kept: first.length };
  }, [yours]);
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

/** The two ways to play, under the deck and under a category's cards. With `asks`, Online opens a sheet first. */
function Ways({ name, asks, onPhone, onOnline }) {
  return (
    <div className="pair">
      <button type="button" className="btn big" aria-label={`One phone, play ${name}`} onClick={onPhone}>
        <Icon of={DeviceMobile} /> One phone
      </button>
      <button type="button" className="btn big mint" aria-label={asks ? 'Online' : `Online, play ${name}`} aria-haspopup={asks && 'dialog'} onClick={onOnline}>
        <Icon of={UsersThree} /> Online
      </button>
    </div>
  );
}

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

function Home({ s, deck, choose, open, ways, onInside, onRules, onRematch, onAccount, onGift }) {
  const me = useAccount();
  const waiting = useCircle().gifts.length > 0 || me?.reports > 0;
  const [hello] = useState(!greeted);
  const screen = useRef(null);
  usePull(screen);
  useEffect(() => {
    greeted = true;
  }, []);
  return (
    <div className={cx('screen rays home', hello && 'hello')} ref={screen}>
      <Note onGift={onGift} onFriends={() => open('friends')} />
      <header className="hero">
        <div className="topbar">
          <span className="grow">2–4 players</span>
          {SOCIAL && <button type="button" className={cx('square', me && 'me')} aria-label={me ? `Friends and account${waiting ? ', something new' : ''}` : 'Sign in'} onClick={() => (me?.name ? open('friends') : onAccount('keep'))}>
            {me && waiting && <span className="dot" />}
            {me ? <Critter p={me.monster} /> : <Icon of={User} />}
          </button>}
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
          <button type="button" className="square" aria-label="Surprise me" onClick={() => choose(surprise(deck.cards, s.categoryId))}>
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

/** Everything before the deal: home, the category list, making a category and who's playing. */
export default function Setup({ s: state, send, onDeal, onRules, onRematch, onOnline, onJoin, onGift, startFriends }) {
  const [inside, setInside] = useState(null); // the category whose cards are open. Looking picks nothing; playing it does
  const [seen, setSeen] = useState(null); // the last one opened from the list, to come back to
  // One you made can be deleted, or lose cards until it can't be played, while it is the chosen one.
  const s = getCategory(state.categoryId) ? state : { ...state, categoryId: DEFAULT_CATEGORY_ID };
  useEffect(() => {
    if (s !== state) send({ type: 'SET_CATEGORY', id: DEFAULT_CATEGORY_ID });
  });
  const deck = useDeck();
  const [making, setMaking] = useState(null); // the category being changed, or null for a new one
  const [fresh, setFresh] = useState(false); // it couldn't be played before, so finishing it picks it
  const [view, setView] = useState(startFriends ? 'friends' : 'home');
  const [tab, setTab] = useState(null); // where the list opens, if not where it was
  const [online, setOnline] = useState(false); // the sheet that asks: host or join?
  const [account, setAccount] = useState(null); // the account sheet: { why, id }
  const openAccount = (why) => {
    play('open');
    setAccount({ why });
  };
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
    setTab(next === 'make' ? 'yours' : null);
    if (next === 'list') setSeen(null);
    setView(next);
    setInside(null);
  };
  const back = (to = 'home') => {
    play('close');
    setView(to);
  };
  const choose = (id) => {
    borrowIfNeeded(id);
    send({ type: 'SET_CATEGORY', id });
  };

  const look = (id) => {
    play('open');
    setSeen(id);
    setInside(id);
  };
  const make = (id) => {
    setMaking(id);
    setFresh(!getCategory(id));
    open('make');
  };
  const host = (id) => {
    choose(id);
    onOnline(id);
  };
  // Under a category's cards, Online hosts that category right away: joining would mean playing another one.
  const ways = (id, asks) => (
    <Ways
      asks={asks}
      name={getCategory(id).name}
      onPhone={() => {
        choose(id);
        open('players');
      }}
      onOnline={() => {
        if (!asks) return host(id);
        play('open');
        setOnline(true);
      }}
    />
  );

  const isMine = getMade(inside) && !getMade(inside).from;
  let screen;
  if (view === 'list') screen = <Picker key={tab} start={seen} surprise={() => surprise(deck.cards, seen)} onBack={() => back()} onOpen={look} onMake={make} onAccount={openAccount} startTab={tab} />;
  else if (view === 'friends') screen = <Friends onBack={() => back()} onAccount={openAccount} onGift={onGift} onMake={() => make(null)} />;
  else if (view === 'make') {
    screen = (
      <Maker
        id={making}
        onBack={() => back('list')}
        onDone={(id) => {
          if (fresh) choose(id);
          setView('list');
          look(id);
        }}
      />
    );
  } else if (view === 'players') screen = <Players s={s} send={send} onBack={() => back(from)} onDeal={onDeal} />;
  else screen = <Home s={s} deck={deck} choose={choose} open={open} ways={ways(s.categoryId, true)} onInside={() => look(s.categoryId)} onRules={onRules} onRematch={onRematch} onAccount={openAccount} onGift={onGift} />;
  return (
    <>
      <div
        ref={(el) => {
          ref.current = el;
          if (el) el.inert = !!inside || !!account || online; // React 18 drops the attribute
        }}
        tabIndex={-1}
        className="view"
      >
        {screen}
      </div>
      {inside && getCategory(inside) && (
        <Inside
          id={inside}
          covered={!!account}
          onBack={() => {
            play('close');
            setInside(null);
          }}
        >
          {ways(inside)}
          {isMine ? (
            <div className="quiet">
              {SOCIAL && <button type="button" onClick={() => { play('open'); setAccount({ why: 'share', id: inside }); }}>
                <Icon of={ShareNetwork} /> Share
              </button>}
              <button type="button" aria-label={`Change ${getCategory(inside).name}`} onClick={() => make(inside)}>
                <Icon of={PencilSimple} /> Change
              </button>
            </div>
          ) : COMMUNITY && getCategory(inside).pool && (
            <div className="quiet">
              <button type="button" onClick={() => { play('open'); setAccount({ why: 'report', id: inside }); }}>
                <Icon of={Flag} /> Report
              </button>
            </div>
          )}
        </Inside>
      )}
      {online && (
        <Sheet title="Play online" onClose={() => { play('close'); setOnline(false); }}>
          <p>Everyone uses their own phone.</p>
          <div className="pair host-join">
            <button type="button" className="btn big mint" onClick={() => host(s.categoryId)}>
              <Icon of={UsersThree} /> Host a room
            </button>
            <button type="button" className="btn big plain" onClick={onJoin}>
              <Icon of={SignIn} /> Join a room
            </button>
          </div>
          <div className="quiet">
            <button type="button" onClick={() => { play('close'); setOnline(false); }}>Not now</button>
          </div>
        </Sheet>
      )}
      {account?.why === 'report' && <Report code={getCategory(account.id).pool} send={flag} done="Done" onClose={() => { play('close'); setAccount(null); }} onDone={() => { play('close'); setAccount(null); setInside(null); }} />}
      {account && account.why !== 'report' && (
        <Account
          {...account}
          onClose={() => { play('close'); setAccount(null); }}
          onChange={(id) => { setAccount(null); make(id); }}
          onSee={() => {
            setAccount(null);
            open('list');
            setTab('community');
          }}
        />
      )}
    </>
  );
}
