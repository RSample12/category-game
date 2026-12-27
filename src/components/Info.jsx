import { COMMUNITY, FRIENDS, SOCIAL } from '../lib/features.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Bug, CaretLeft, ChatCircleDots, ChatText, Crosshair, Info as InfoIcon, Question, ShieldCheck, Stamp, SquaresFour } from '@phosphor-icons/react';
import { PAGES } from '../lib/usePage.js';
import { EMAIL } from '../lib/contact.js';
import { play } from '../lib/sound.js';
import Icon from './Icon.jsx';
import ShareButton from './ShareButton.jsx';
import { cx } from './shared.jsx';

const STEPS = [
  { icon: ChatCircleDots, name: 'Ask', text: 'One yes/no question, out loud.' },
  { icon: Stamp, name: 'Rule out', text: 'Stamp every card it can’t be.' },
  { icon: Crosshair, name: 'Or guess', text: 'Name their secret before they name yours.', hot: true },
];

function Rules() {
  return (
    <>
      {STEPS.map((x) => (
        <div className="step" key={x.name}>
          <span className={x.hot ? 'tile' : 'tile cool'}>
            <Icon of={x.icon} />
          </span>
          <span className="two">
            <b>{x.name}</b>
            <span>{x.text}</span>
          </span>
        </div>
      ))}
      <h2>Good to know</h2>
      <p>You rule out or guess in a turn, never both.</p>
      <p>You can undo a stamp until your turn ends. Then it locks.</p>
      <p>Down to one card? End your turn, then guess it on your next one.</p>
      <p>A wrong guess ends your turn and rules that card out. Run out of cards and you’re out.</p>
      <p>With 3 or 4 players, you question the next player in the list. The game always tells you who.</p>
      <h2>Your own categories</h2>
      <p>Tap See all, then Yours, to make one with 12 to 21 cards. Tap the heart on any category to keep it there too. Both come first when you swipe on Home.</p>
      <p>They’re kept on this phone only, so clearing your browser’s data for this site deletes them. Sign in with Google at the bottom of Yours to have them on any phone.</p>
      {FRIENDS && <p>To send one you made, open it and tap Share, then Send to a friend. They don’t need to sign in.</p>}
      {COMMUNITY && <>
        <h2>The community</h2>
        <p>Tap See all, then Community, to play what other people made. Tap a heart to keep one in Yours.</p>
        <p>To add your own, open it, tap Share, then Share with everyone. You sign in first. A person checks it before anyone sees it, so it can take a day or two. You can take it down anytime. If you change your cards, share again so everyone gets the new ones.</p>
        <p>By sharing with everyone you agree to keep it fine for all ages: nothing mean, sexual or violent, no names of people you know, no phone numbers, addresses or links, and nothing copied from someone else’s category. We can take down what breaks these rules, and stop people who keep breaking them.</p>
        <p>See one that isn’t OK? Open it and tap Report.</p>
      </>}
      {FRIENDS && <>
        <h2>Friends</h2>
        <p>Tap your monster at the top of Home, then Add a friend, and send them your invite link. Once you’re friends, you can send each other categories in one tap. You both need to be signed in. You can remove or block anyone, and they aren’t told.</p>
        <p>Got one that isn’t OK? Tap the flag on the page its link opens. We check every report and take down what’s mean, sexual or private.</p>
      </>}
      <h2>Game modes</h2>
      <p><b>Best of 3:</b> the first to win two rounds wins the match.</p>
      <p><b>Speed duel:</b> you each get one clock for the whole game. It only runs on your turns. Run out and you lose.</p>
      <p><b>Last one standing:</b> guess right to knock a player out, then question the next one. For 3 or 4 players.</p>
      <p><b>First to solve:</b> the first right guess wins, even with 3 or 4 players.</p>
      <p><b>All against one:</b> you take turns holding the only secret. The others share one board, with the phone in the middle. Ask, rule out, and guess in the same turn if you dare: right is a point, wrong misses you a turn. Most points wins. For 3 or 4 players.</p>
      <p><b>Online:</b> a phone each, for 2 to 4 players, with every mode and clock above. Pick a category, tap Online, then Host a room, and send your friends the link. Got a code from a friend? Tap Online, then Join a room. Ask your questions out loud, in the same room or on a call. If someone’s phone goes away in a game of 3 or 4, the others can go on without them.</p>
      <div className="end">
        <ShareButton where="setup">Share the game</ShareButton>
      </div>
    </>
  );
}

function About() {
  return (
    <>
      <p className="lede">A guessing game for 2–4 players. Pass one phone around the table, or play a friend with a phone each. Work out someone’s secret card before someone works out yours.</p>
      <p>Free to play, with no ads and no account needed.</p>
      <h2>Made with</h2>
      <p>
        Characters are Critters by DiceBear. Icons are Phosphor. Some sounds are by Kenney. The fonts are Rammetto One and Figtree. <a href="/licenses.txt">Read the licenses</a>
      </p>
      <h2>Names and trademarks</h2>
      <p>Guesswork is an independent game. Names of people, characters, shows, games, restaurants and other brands on the cards are used only to identify them, and belong to their respective owners. This game is not affiliated with, sponsored by, or endorsed by any of them.</p>
    </>
  );
}

function Privacy() {
  return (
    <>
      <p className="lede">On one phone, your game stays on your phone. Playing online, the room is kept only while it’s open.</p>
      <p>Guesswork has no ads, and you never need an account to play. You type a name for yourself, which can be anything, and the cards of any category you make.</p>
      <h2>What stays on your phone</h2>
      <p>To let you resume a game after a refresh, the game saves its current state in your browser’s local storage: the player names you typed, the category, the current round, who won your last game, everyone’s wins, and whether you’ve finished a game online. Your sound setting, the categories you make and the ones you save are kept the same way. So is a copy of the game itself, so you can play on one phone without signal. None of that leaves your device, unless you play a category you made online or sign in. You can erase it any time by clearing this site’s data in your browser settings.</p>
      <h2>If you sign in</h2>
      <p>Signing in is optional. It keeps your categories in an account, so they’re on every phone you sign in on{FRIENDS && ', and lets you send them to friends'}.</p>
      <p>You sign in with Google, through Google’s Firebase Authentication. It keeps your Google name, email address, profile picture link and an account number, so it knows you next time. We use them only to sign you in, and never send marketing email.</p>
      <p>Our own server, run by Supabase in the United States, keeps the account number, {SOCIAL && 'the name and monster you pick for friends, '}the categories you made or kept, and the ones you saved. It does not keep your email address or your Google name.</p>
      {FRIENDS && <p>When you send a category, anyone with its link can see its cards and the name and monster you picked. The link stops working when you delete the category or your account.</p>}
      <p>To delete your account, tap See all, then Yours, then Account at the bottom, then Delete account. That removes everything above from both places right away, though backups may take a few weeks to clear.</p>
      <p>Accounts aren’t meant for children under 13.</p>
      {COMMUNITY && <>
        <h2>If you share with everyone</h2>
        <p>Anyone can then see that category and the player name you picked. Others can keep a copy, which stays with them when you take yours down.</p>
        <p>Before that, one of us reads it: the category’s name, its cards and your player name. We keep the answer with your category. It all goes when you take it down or delete your account, unless it was reported and we still have to look.</p>
        <p>When someone saves or reports a category in the community, we keep a scrambled code of their internet connection with it, so one person counts once.</p>
      </>}
      {FRIENDS && <>
        <h2>If you add friends</h2>
        <p>Our server also keeps who your friends are, your invite link, who you blocked, and which categories are waiting for you. Friends only see the name and monster you picked and what you send them. Anyone with your invite link sees your name and monster too. All of it goes when you delete your account.</p>
      </>}
      {SOCIAL && <>
        <h2>If you report a category</h2>
        <p>We keep the reason you picked and the category as it was, so we can check it. You stay anonymous: we never tell its maker who reported it. It’s deleted once we’ve decided, or when the maker deletes their account.</p>
      </>}
      <h2>When you play online</h2>
      <p>Your phones need somewhere to meet, so a room is kept on a server run by Supabase, in the United States. It holds the names you all typed, the category (with its cards, if you made it), the mode, the boards, how long each turn takes, and who won. It is not used for anything but your game. A room is deleted when everyone leaves it, or after a day without a move. Anyone with a room’s link or code can join it while there is a free seat. Your phone remembers the name you used and the room you are in.</p>
      <h2>Anonymous analytics</h2>
      <p>We use Vercel Web Analytics to understand how many people visit and which parts of the game get used. It records page views and a few simple events, such as a game starting or finishing, which of our categories was picked, and when someone taps Share, opens a room{SOCIAL ? ', signs in, sends, shares or keeps a category, or adds a friend' : ' or signs in'}. It also sees rough information your browser sends, like country, device type and browser.</p>
      <p>Our own server, run by Supabase in the United States, also keeps a daily total of games started, played again and finished, by mode, number of players, category, and whether it was in a room, and of how often the game broke, and on which screen. They’re only numbers: nothing about who played is saved with them.</p>
      <p>Analytics uses no cookies. No names, and nothing you type, is sent. A category you made is only counted as “own”. Visitors are not tracked across other websites, and the data is not sold.</p>
      <h2>Stopping abuse</h2>
      <p>So nobody can flood the game, our server counts how often one internet connection opens rooms{SOCIAL ? ' or links, signs in or sends a report' : ' or signs in'}. It turns the IP address into a scrambled code first, and only keeps the code. The counts are deleted within a few hours.{SOCIAL && ' A report keeps the code until it’s been checked, so one person can’t report twice.'}</p>
      <h2>Hosting</h2>
      <p>The game is hosted by Vercel, online rooms and accounts by Supabase, and Google sign-in by Google. Like any web host, they may keep standard server logs, such as IP address and request time, for security and operation.</p>
      <h2>Questions</h2>
      <p>To ask what we have about you, or for anything else about your privacy, write to <a className="mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      <h2>Changes</h2>
      <p>If this policy changes, the date here will change with it. Last updated December 27, 2026.</p>
    </>
  );
}

const TOPICS = [
  { icon: Bug, name: 'Something’s broken', text: 'Say which phone you’re playing on.', subject: 'Guesswork: something is broken' },
  { icon: Question, name: 'A card is confusing', text: 'Tell us the card and its category.', subject: 'Guesswork: a confusing card' },
  { icon: SquaresFour, name: 'A category idea', text: 'What would you like to play?', subject: 'Guesswork: a category idea' },
];

function Feedback() {
  return (
    <>
      <p className="lede">What’s it about? Pick one to write us an email.</p>
      {TOPICS.map((x) => (
        <a className="step" key={x.name} href={`mailto:${EMAIL}?subject=${encodeURIComponent(x.subject)}`}>
          <span className="tile cool">
            <Icon of={x.icon} />
          </span>
          <span className="two">
            <b>{x.name}</b>
            <span>{x.text}</span>
          </span>
        </a>
      ))}
      <p>
        Or write to <a className="mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
      </p>
    </>
  );
}

const TABS = {
  rules: { tab: 'Rules', title: 'How to play', icon: BookOpen, Body: Rules },
  about: { tab: 'About', title: 'About', icon: InfoIcon, Body: About },
  privacy: { tab: 'Privacy', title: 'Privacy', icon: ShieldCheck, Body: Privacy },
  feedback: { tab: 'Feedback', title: 'Feedback', icon: ChatText, Body: Feedback },
};

/**
 * Rules, About, Privacy and Feedback side by side in one strip. Tap a tab or swipe: the strip slides,
 * the header and tabs stay put. It lies over the game, which is still there underneath.
 */
export default function Info({ page, go, onBack, closing }) {
  const strip = useRef(null);
  const settle = useRef(0);
  const at = useRef(null); // the page the strip was last sent to, or settled on
  const back = useRef(null);

  const slideTo = (name, behavior) => {
    at.current = name;
    strip.current.scrollTo({ left: PAGES.indexOf(name) * strip.current.clientWidth, behavior });
  };

  useLayoutEffect(() => {
    if (at.current === page) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slideTo(page, at.current === null || calm ? 'instant' : 'smooth');
  }, [page]);

  useEffect(() => {
    back.current?.focus({ preventScroll: true });
    const onResize = () => slideTo(at.current, 'instant');
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(settle.current);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // After a swipe, the page that came to rest becomes the current one.
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = strip.current;
      if (!el || closing) return;
      const name = PAGES[Math.round(el.scrollLeft / el.clientWidth)];
      if (name === at.current) return;
      at.current = name;
      go(name);
    }, 90);
  };

  return (
    <div className={cx('screen panel info', closing && 'closing')} role="region" aria-label="About the game">
      <div className="titlebar">
        <button type="button" className="square" aria-label="Back to the game" ref={back} onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1 key={page}>{TABS[page].title}</h1>
      </div>
      <div className="strip" ref={strip} onScroll={onScroll}>
        {PAGES.map((name) => {
          const { Body, title } = TABS[name];
          return (
            <section
              key={name}
              className="help"
              aria-label={title}
              ref={(el) => {
                if (el) el.inert = name !== page; // React 18 drops the attribute
              }}
            >
              <Body />
            </section>
          );
        })}
      </div>
      <nav className="tabs" aria-label="Pages">
        {PAGES.map((name) => (
          <a
            key={name}
            href={`/${name}`}
            aria-current={name === page ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let the browser open a new tab
              e.preventDefault();
              if (name !== page) play('select');
              go(name);
            }}
          >
            <Icon of={TABS[name].icon} /> {TABS[name].tab}
          </a>
        ))}
      </nav>
    </div>
  );
}

/** Keeps the pages on screen while they slide away. */
export function useLeaving(page, ms = 260) {
  const [shown, setShown] = useState(page);
  useEffect(() => {
    if (page) {
      setShown(page);
      return undefined;
    }
    const t = setTimeout(() => setShown(null), ms);
    return () => clearTimeout(t);
  }, [page, ms]);
  return page ?? shown;
}
