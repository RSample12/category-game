import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  reducer,
  createInitialState,
  restoreState,
  serialize,
  dealSecrets,
  remainingIds,
  isAllOnOne,
  limitOf,
  midMatch,
  revealing,
} from './game/engine.js';
import { getCategory, publicId } from './data/categories.js';
import './lib/yours.js'; // before a saved game is read: it may be of a category made on this phone
import { buzz } from './lib/haptics.js';
import { play, unlock } from './lib/sound.js';
import { trackEvent } from './lib/analytics.js';
import { read, write } from './lib/storage.js';
import { soundFor } from './lib/soundEvents.js';
import TopButtons from './components/TopButtons.jsx';
import LeaveGame from './components/LeaveGame.jsx';
import { nameOf } from './components/shared.jsx';
import Setup from './components/Setup.jsx';
import Dealing from './components/Dealing.jsx';
import Reveal from './components/Reveal.jsx';
import Handoff from './components/Handoff.jsx';
import Turn from './components/Turn.jsx';
import Over from './components/Over.jsx';
import Info, { useLeaving } from './components/Info.jsx';
import { usePage } from './lib/usePage.js';
import Online from './online/Online.jsx';
import { codeInUrl } from './online/api.js';
import Gift from './components/Gift.jsx';
import Invite from './components/Invite.jsx';
import { got, inviteInUrl } from './lib/friends.js';
import { giftInUrl, hold } from './lib/account.js';
import { FRIENDS } from './lib/features.js';

const STORAGE_KEY = 'category-detectives:v2';
const DEALING_MS = 1500; // long enough for four cards to land

function init() {
  try {
    const saved = read(STORAGE_KEY);
    if (saved) return restoreState(saved);
  } catch {
    /* unreadable: start fresh */
  }
  return createInitialState();
}

/** What a screen reader should hear when the screen changes. */
function announcement(s) {
  switch (s.screen) {
    case 'setup': return 'Guesswork. Pick a lineup and play.';
    case 'dealing': return 'Dealing cards.';
    case 'reveal':
      return s.revealStep % 2 === 0
        ? `Hand the phone to ${nameOf(s, revealing(s))}.`
        : `${nameOf(s, revealing(s))}, your secret is on screen.`;
    case 'handoff': return `Pass the phone to ${nameOf(s, s.current)}.`;
    case 'turn':
      return `${nameOf(s, s.current)}'s turn, questioning ${nameOf(s, s.targets[s.current])}. ${remainingIds(s, s.current).length} cards left.`;
    case 'over': return `${nameOf(s, s.winner)} wins${midMatch(s) ? ' the round' : ''}.`;
    default: return '';
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  // Playing in a room takes the place of everything here. The one-phone game waits as it was.
  const [online, setOnline] = useState(() => (codeInUrl() ? { how: 'link', code: codeInUrl() } : null));
  const [gift, setGift] = useState(giftInUrl); // a friend's category, opened from a link
  const [invite, setInvite] = useState(inviteInUrl); // somebody wants to be friends
  useEffect(() => {
    if (!FRIENDS && /[?&](gift|friend)=/.test(window.location.search)) window.history.replaceState(null, '', '/'); // an old link just opens the game
  }, []);
  const [toFriends, setToFriends] = useState(false); // Setup opens at the friends page
  useEffect(() => {
    if (toFriends) setToFriends(false); // once: Setup has started there by now
  }, [toFriends]);
  useEffect(() => hold(state.screen !== 'setup' || !!online), [state.screen, online]); // no changes from other phones during a game
  const [leaving, setLeaving] = useState(false);
  const root = useRef(null);
  const { page, go, close } = usePage();
  const shownPage = useLeaving(page);
  const opener = useRef(null);
  useEffect(() => {
    document.title = page ? `${page[0].toUpperCase()}${page.slice(1)} | Guesswork` : 'Guesswork';
    if (page || !opener.current) return;
    play('close');
    opener.current.focus({ preventScroll: true });
    opener.current = null;
  }, [page]);

  // Stable dispatch with small haptic cues.
  const send = useCallback((action) => {
    dispatch(action);
    if (action.type === 'TAP_ITEM') buzz(8);
    else if (action.type === 'END_TURN' || action.type === 'SHEET_CONFIRM') buzz(18);
    if (['SET_CATEGORY', 'SET_PLAYERS', 'SET_RULES', 'SET_DUEL', 'SET_TIMER', 'SET_CLOCK'].includes(action.type)) play('select');
  }, []);

  const deal = useCallback(
    (type) => {
      const game = type === 'REMATCH' && state.screen === 'setup' ? state.last : state; // Home rematches the last finished game
      trackEvent(type === 'REMATCH' ? 'rematch' : 'game_started', {
        category: publicId(game.categoryId),
        players: game.count,
        rules: game.count > 2 ? game.rules : game.duel,
        timer: limitOf(game),
      });
      send({ type, ...dealSecrets(game.categoryId, game.count) });
    },
    [send, state],
  );

  // Anonymous count of finished games (no names, no personal data). Only when the game ends here:
  // a refresh opens on the winner screen again, and that game was counted already.
  const counted = useRef(state.screen);
  useEffect(() => {
    const from = counted.current;
    counted.current = state.screen;
    if (state.screen === 'over' && from !== 'over' && !midMatch(state)) trackEvent('game_finished', { category: publicId(state.categoryId) });
  }, [state.screen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist so an accidental refresh can resume the game (secrets stay hidden on restore).
  useEffect(() => {
    write(STORAGE_KEY, serialize(state));
  }, [state]);

  // Browsers only allow audio after a gesture: start it on the first tap or key press.
  useEffect(() => {
    const start = () => unlock();
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, []);

  // Sound follows what changed in the game (see lib/soundEvents.js).
  const prevState = useRef(null);
  useEffect(() => {
    const name = soundFor(prevState.current, state);
    prevState.current = state;
    if (name) play(name);
  }, [state]);

  // The "dealing" screen is a short beat before the first private reveal.
  useEffect(() => {
    if (state.screen !== 'dealing') return undefined;
    const t = setTimeout(() => dispatch({ type: 'DEAL_DONE' }), DEALING_MS);
    return () => clearTimeout(t);
  }, [state.screen]);

  // Move focus and scroll to the top whenever the screen changes.
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (state.screen === 'handoff') buzz(14);
    if (state.screen === 'over') buzz([30, 60, 30]);
  }, [state.screen, state.revealStep, state.current]); // eslint-disable-line react-hooks/exhaustive-deps -- `current` is the player whose turn it is, not a ref

  // Leaving asks first while a game is on. Once it is over there is nothing to lose.
  const over = state.screen === 'over' && !midMatch(state);
  const stay = useCallback(() => {
    play('close');
    setLeaving(false);
  }, []);
  const tools = (
    <TopButtons
      homeLabel={over ? 'Home' : undefined}
      onHome={() => {
        if (over) {
          send({ type: 'GO_HOME' });
          return;
        }
        play('open');
        setLeaving(true);
      }}
    />
  );

  let view;
  switch (state.screen) {
    case 'setup': view = <Setup startFriends={toFriends} onGift={setGift} s={state} send={send} onDeal={() => deal('DEAL')} onRematch={() => deal('REMATCH')} onOnline={(categoryId) => setOnline({ how: 'host', categoryId })} onJoin={() => {
      play('open');
      setOnline({ how: 'code' });
    }} onRules={() => {
      opener.current = document.activeElement;
      play('open');
      go('rules');
    }} />; break;
    case 'dealing': view = <Dealing one={isAllOnOne(state)} count={state.count} categoryName={getCategory(state.categoryId).name} />; break;
    case 'reveal': view = <Reveal s={state} send={send} tools={tools} />; break;
    case 'handoff': view = <Handoff s={state} send={send} tools={tools} />; break;
    case 'turn': view = <Turn key={state.turn} s={state} send={send} tools={tools} paused={leaving || !!page} />; break;
    case 'over': view = <Over s={state} send={send} tools={tools} onRematch={() => deal('REMATCH')} onNextRound={() => send({ type: 'NEXT_ROUND', ...dealSecrets(state.categoryId, state.count) })} />; break;
    default: view = null;
  }

  if (FRIENDS && invite) {
    return (
      <Invite
        code={invite}
        onDone={(friends) => {
          window.history.replaceState(null, '', '/');
          setInvite(null);
          setToFriends(friends);
        }}
      />
    );
  }
  if (FRIENDS && gift) {
    return (
      <Gift
        code={gift}
        onDone={(id) => {
          window.history.replaceState(null, '', '/');
          got(gift);
          setGift(null);
          if (id && state.screen === 'setup') send({ type: 'SET_CATEGORY', id }); // a game that's on isn't touched
        }}
      />
    );
  }
  if (online) return <Online entry={online} onExit={() => setOnline(null)} />;

  return (
    <div id="app" ref={root} tabIndex={-1}>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement(state)}
      </p>
      <main
        ref={(el) => {
          if (el) el.inert = leaving || !!page; // React 18 drops the attribute
        }}
      >
        {view}
      </main>
      {shownPage && <Info page={shownPage} go={go} onBack={close} closing={!page} />}
      {leaving && (
        <LeaveGame
          p={state.screen === 'reveal' ? revealing(state) : state.current}
          onStay={stay}
          onLeave={() => {
            setLeaving(false);
            send({ type: 'GO_HOME' });
          }}
        />
      )}
    </div>
  );
}
