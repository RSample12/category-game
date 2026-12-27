import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ArrowCounterClockwise, CaretLeft, CaretRight, Cards, CheckCircle, EyeSlash, House, Lock, ShareNetwork, SignOut, SquaresFour } from '@phosphor-icons/react';
import { CATEGORIES, getCategory, getItem, lend, publicId } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { ownOf } from '../lib/community.js';
import { reducer } from '../game/engine.js';
import { buzz } from '../lib/haptics.js';
import { play } from '../lib/sound.js';
import { shareLink } from '../lib/share.js';
import { soundFor } from '../lib/soundEvents.js';
import { trackEvent } from '../lib/analytics.js';
import Critter from '../components/Critter.jsx';
import Dealing from '../components/Dealing.jsx';
import FitName from '../components/FitName.jsx';
import Icon from '../components/Icon.jsx';
import Inside from '../components/Inside.jsx';
import LeaveGame from '../components/LeaveGame.jsx';
import Over from '../components/Over.jsx';
import PeekButton from '../components/PeekButton.jsx';
import Picker from '../components/Picker.jsx';
import TopButtons from '../components/TopButtons.jsx';
import Turn from '../components/Turn.jsx';
import { cx, plural, useSettled, wordSize } from '../components/shared.jsx';
import { ask, codeInUrl, markPlayed, putInUrl, roomLink, savedName } from './api.js';
import { useRoom } from './useRoom.js';

const DEALING_MS = 1500;
const CODE_LENGTH = 4;
const TROUBLE = {
  offline: 'No connection. Check your internet and try again.',
  full: 'That room is full. Two people are already playing.',
  gone: 'There’s no open room with that code.',
  busy: 'That didn’t work. Try again.',
  slow: 'That was a lot of tries. Wait a few minutes and try again.',
};
const trouble = (e) => (e ? TROUBLE[e] ?? TROUBLE.busy : '');

function BackBar({ title, onBack, children }) {
  return (
    <header className="titlebar">
      <button type="button" className="square" aria-label="Back" onClick={onBack}>
        <Icon of={CaretLeft} />
      </button>
      <h1>{title}</h1>
      {children}
    </header>
  );
}

/** The room code, written like the game's title. */
const Code = ({ code }) => (
  <div className="code" aria-hidden="true">
    {Array.from({ length: CODE_LENGTH }, (_, i) => (
      <b key={i} className={cx(!code[i] && 'none')}>
        {code[i]}
      </b>
    ))}
  </div>
);

function NameField({ p, value, onChange, onDone, label = 'Your name' }) {
  return (
    <label>
      <Critter p={p} />
      <input
        className={value.length > 8 ? 'long' : ''}
        maxLength={14}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onDone}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );
}

/** One screen for everything before the room: who you are, and which room. */
function Door({ entry, enter, busy, gone, onExit }) {
  const [code, setCode] = useState(entry.code ?? '');
  const [found, setFound] = useState(null); // what `look` said about the code
  const [error, setError] = useState(gone ? 'gone' : null);
  const [name, setName] = useState(savedName);
  const hosting = entry.how === 'host';
  const looking = useRef(null);

  const look = useCallback(async (c) => {
    looking.current = c;
    setError(null);
    const answer = await ask({ op: 'look', code: c });
    if (looking.current !== c) return;
    if (answer.error || answer.full) setError(answer.error ?? 'full');
    else {
      play('open');
      setFound(answer);
    }
  }, []);
  useEffect(() => {
    if (entry.code && !gone) look(entry.code);
  }, [entry.code, gone, look]);

  const go = async (as = name) => {
    const problem = await enter(hosting ? { op: 'create', name: as, categoryId: entry.categoryId, own: ownOf(entry.categoryId) } : { op: 'join', code, name: as });
    if (!problem) {
      play('open');
      trackEvent(hosting ? 'room_opened' : 'room_joined', { category: publicId(hosting ? entry.categoryId : found.categoryId) });
    } else setError(problem);
  };
  // A host who has played before goes straight in: the name can still be changed in the room.
  const started = useRef(false);
  useEffect(() => {
    if (!hosting || !savedName() || started.current) return;
    started.current = true;
    go(savedName());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!hosting && !found) {
    return (
      <div className="screen panel">
        <BackBar title="Join a room" onBack={onExit} />
        <div className="fill room">
          <label className="codebox">
            <span>What’s the code?</span>
            <Code code={code} />
            <input
              autoFocus={!entry.code}
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck="false"
              enterKeyHint="go"
              aria-label="Room code, 4 letters"
              value={code}
              onChange={(e) => {
                const next = e.target.value.replace(/[^a-z]/gi, '').slice(0, CODE_LENGTH).toUpperCase();
                setCode(next);
                looking.current = null;
                setError(null);
                if (next.length === CODE_LENGTH) look(next);
              }}
            />
          </label>
          <p className="say" role="status">
            {trouble(error) || (code.length === CODE_LENGTH ? 'Looking for the room…' : 'Ask whoever opened the room. It’s at the top of their screen.')}
          </p>
          {error && code.length === CODE_LENGTH && (
            <button type="button" className="btn" onClick={() => look(code)}>
              <Icon of={ArrowCounterClockwise} /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const category = getCategory(hosting ? entry.categoryId : found.categoryId);
  return (
    <form
      className="screen rays invite"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) go();
      }}
    >
      <div className="topbar">
        <button type="button" className="square" aria-label={hosting ? 'Back' : 'Not now, go home'} onClick={onExit}>
          <Icon of={hosting ? CaretLeft : House} />
        </button>
      </div>
      <div className="fill">
        <h1>
          <FitName className="fit" text={hosting ? 'What should friends call you?' : `${found.host} wants to play!`} maxLines={2} min={20} oneLineFloor={0.7} />
        </h1>
        <Critter p={0} />
        <div className="lot">
          <span className={cx('tile', category.themes[0])}>
            <Icon of={iconOf(category)} />
          </span>
          <span className="two">
            <b>{category.name}</b>
            <span>Duel. First right guess wins.</span>
          </span>
        </div>
        <div className="names">
          <NameField p={hosting ? 0 : 1} value={name} onChange={setName} />
        </div>
        <p className="say" role="status">{trouble(error)}</p>
      </div>
      <div className="foot dark">
        <button type="submit" className="btn big" disabled={busy}>
          {busy ? 'One moment…' : hosting ? 'Open the room' : found.host.length > 9 ? 'Join the room' : `Join ${found.host}’s room`}
        </button>
      </div>
    </form>
  );
}

function SendLink({ code, small }) {
  const [note, setNote] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onClick = async () => {
    play('tap');
    const how = await shareLink({ title: 'Guesswork', text: `Play Guesswork with me! Room ${code}`, url: roomLink(code) });
    setNote(how === 'copied' ? 'Link copied. Paste it to a friend.' : how === 'failed' ? roomLink(code) : '');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(''), 4000);
  };
  return (
    <>
      <button type="button" className={cx('btn', small ? '' : 'big mint')} onClick={onClick}>
        <Icon of={ShareNetwork} /> Send the link
      </button>
      <p className="toast" role="status">{note}</p>
    </>
  );
}

/** Before a game: who's here, what you'll play, and how to get a friend in. */
function Lobby({ room, here, move, busy, onLeave }) {
  const { you, players, code } = room;
  const host = you === 0;
  const friend = players[1 - you];
  const category = getCategory(room.categoryId);
  const [name, setName] = useState(players[you].name);
  const [view, setView] = useState(null); // null | 'list' | 'inside', on top of the room
  const [pick, setPick] = useState(null); // the one open in the list
  const shut = () => {
    play('close');
    setView(null);
  };
  const rename = () => {
    const next = name.trim();
    if (!next) setName(players[you].name);
    else if (next !== players[you].name) move('name', { name: next });
  };
  const joined = players.length > 1;
  const before = useRef(joined);
  useEffect(() => {
    if (joined && !before.current) {
      play('handoff');
      buzz(20);
    }
    before.current = joined;
  }, [joined]);

  if (view === 'list' || view === 'pick') {
    return (
      <>
        {/* The key matters: without it React keeps this element, still inert, for the room itself. */}
        <div key="list" ref={(el) => { if (el) el.inert = view === 'pick'; }}>
          <Picker
            surprise={() => {
              const others = CATEGORIES.filter((c) => c.id !== pick);
              return others[Math.floor(Math.random() * others.length)].id;
            }}
            onBack={shut}
            onOpen={(id) => {
              play('open');
              setPick(id);
              setView('pick');
            }}
          />
        </div>
        {view === 'pick' && (
          <Inside
            id={pick}
            onBack={() => {
              play('close');
              setView('list');
            }}
          >
            <button
              type="button"
              className="btn big"
              onClick={() => {
                move('category', { categoryId: pick, own: ownOf(pick) });
                play('select');
                setView(null);
              }}
            >
              Play this one
            </button>
          </Inside>
        )}
      </>
    );
  }
  return (
    <div className="screen panel" key="room">
      <BackBar title={host ? 'Your room' : `${players[0].name}’s room`} onBack={onLeave} />
      <div className="fill room">
        {room.left && !joined && <p className="say">{room.left} left. Someone else can join with the same link.</p>}
        <Code code={code} />
        <p className="sr-only">The room code is {[...code].join(' ')}</p>
        {!joined && <SendLink code={code} />}
        <ul className="who" aria-label="Who’s here">
          {[0, 1].map((p) => (
            <li key={p} className={cx(!players[p] && 'wait')}>
              {players[p] ? <Critter p={p} /> : <span className="empty" aria-hidden="true">?</span>}
              {p === you ? (
                <input
                  maxLength={14}
                  autoComplete="off"
                  autoCapitalize="words"
                  enterKeyHint="done"
                  aria-label="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={rename}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
              ) : (
                <b>{players[p]?.name ?? 'Waiting'}</b>
              )}
              <span>{p === you ? 'You' : !players[p] ? 'for a friend' : here && !here.includes(players[p].id) ? 'Phone is away' : 'Ready'}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="option"
          onClick={() => {
            play('open');
            setPick(null);
            setView(host ? 'list' : 'inside');
          }}
        >
          <Icon of={iconOf(category)} />
          <span className="two">
            <span>{host ? 'Category' : 'Category. Tap to see inside'}</span>
            <b>{category.name}</b>
          </span>
          <Icon of={CaretRight} />
        </button>
        <p className="say">First right guess wins. Ask your questions out loud, together or on a call.</p>
      </div>
      <div className="foot dark">
        {host ? (
          <button type="button" className="btn big" disabled={!joined || busy} onClick={() => move('deal')}>
            <Icon of={Cards} /> {joined ? 'Deal' : 'Deal when a friend joins'}
          </button>
        ) : (
          <button type="button" className="btn big" disabled>
            {players[0].name.length > 9 ? 'Waiting for the deal' : `Waiting for ${players[0].name} to deal`}
          </button>
        )}
      </div>
      {view === 'inside' && (
        <Inside id={room.categoryId} onBack={shut}>
          <button type="button" className="btn big" onClick={shut}>
            Back to the room
          </button>
        </Inside>
      )}
    </div>
  );
}

function Secret({ room, tools, onDone }) {
  const { game, you, players } = room;
  const item = getItem(game.categoryId, game.secrets[you]).name;
  const ready = useSettled(room.deal);
  useEffect(() => play('flip'), []);
  return (
    <div className="screen rays reveal">
      <div className="topbar">
        <span className="grow">{game.current === you ? 'You go first' : `${players[1 - you].name} goes first`}</span>
        {tools}
      </div>
      <div className="fill">
        <h1>
          <span>Secret for</span> <FitName className="name" text={players[you].name} maxLines={1} min={18} oneLineFloor={0.4} />
        </h1>
        <Critter p={you} />
        <div className="secret" role="img" aria-label={`Your secret is ${item}`}>
          <span>Your secret</span>
          <FitName text={item} maxLines={3} min={16} />
          <span>{getCategory(game.categoryId).name}</span>
        </div>
        <p>Keep it to yourself. {players[1 - you].name} will ask you about it. You can peek again any time it’s their turn.</p>
      </div>
      <div className="foot">
        <button type="button" className="btn big" disabled={!ready} onClick={onDone}>
          <Icon of={EyeSlash} /> Hide it
        </button>
      </div>
    </div>
  );
}

/** What the last turn came to, said to this player. */
function news({ game: { report: r, categoryId }, you, players }) {
  if (!r) return '';
  const who = r.p === you ? 'You' : players[r.p].name;
  if (r.kind === 'accused') return `${who} guessed ${getItem(categoryId, r.itemId).name}. Wrong!`;
  return r.count > 0 ? `${who} ruled out ${plural(r.count, 'card')}.` : `${who} ruled nothing out.`;
}

/**
 * Your turn. Taps stay on this phone; the server gets the turn when it ends, or the guess.
 * The board is the one-phone game's own, playing on a copy of the state without the other secret.
 */
function MyTurn({ room, move, tools }) {
  const [s, dispatch] = useReducer(reducer, room.game);
  const now = useRef(s);
  now.current = s;
  const send = useCallback(
    (action) => {
      const { turn, boards, current, sheet } = now.current;
      if (action.type === 'END_TURN') move('turn', { turn, out: boards[current].pending });
      else if (action.type === 'SHEET_CONFIRM') move('guess', { turn, id: sheet.itemId });
      else dispatch(action);
      if (action.type === 'TAP_ITEM') buzz(8);
      else if (action.type === 'END_TURN' || action.type === 'SHEET_CONFIRM') buzz(18);
    },
    [move],
  );
  const before = useRef(s);
  useEffect(() => {
    const name = soundFor(before.current, s);
    before.current = s;
    if (name) play(name);
  }, [s]);
  return <Turn s={s} send={send} tools={tools} />;
}

function TheirTurn({ room, here, tools }) {
  const { game: g, you, players } = room;
  const them = players[1 - you];
  const { items } = getCategory(g.categoryId);
  const away = here && !here.includes(them.id);
  return (
    <div className="screen rays turn waiting">
      <header className="turnbar">
        <Critter p={1 - you} className="alone" />
        <div className="grow">
          <h1>
            <FitName className="name" text={`${them.name}’s turn`} maxLines={1} min={10} oneLineFloor={0.35} />
          </h1>
          <span>{away ? 'Their phone is away' : `${g.cards[1 - you]} left, turn ${g.turn}`}</span>
        </div>
        {tools}
      </header>
      <div className="controls">
        <p className="news" role="status">{away ? `${them.name} can come back with the same link.` : news(room) || `${them.name} goes first.`}</p>
        <div className="tip">
          <p>Answer {them.name}’s question.</p>
          <PeekButton
            className={`answerer p${you}`}
            secretName={getItem(g.categoryId, g.secrets[you]).name}
            label="Hold to peek"
            owner="Your secret"
            ariaLabel="Hold to see your secret card"
          />
        </div>
      </div>
      <ul className="fill board" aria-label="Your board" style={{ '--rows': Math.ceil(items.length / 3) }}>
        {items.map(({ id, name }) => {
          const out = g.boards[you].locked.includes(id);
          return (
            <li key={id} className={cx('card', wordSize(name), out && 'locked')}>
              {name}
              {out && <span className="sr-only">, ruled out</span>}
            </li>
          );
        })}
      </ul>
      <div className="foot">
        <p className="next">
          <Icon of={Lock} /> Your board. You’re up next
        </p>
      </div>
    </div>
  );
}

function Finished({ room, move, busy, tools, onLeave }) {
  const { game, players, you, again, deal } = room;
  const them = players[1 - you];
  const asked = again.includes(players[you].id);
  const s = { ...game, scores: players.map((p) => p.wins) };
  return (
    <Over s={s} tools={tools}>
      {!asked && again.length > 0 && (
        <p className="ready" role="status">
          <Icon of={CheckCircle} /> {them.name} wants a rematch
        </p>
      )}
      <button type="button" className="btn big" disabled={asked || busy} onClick={() => move('rematch', { deal })}>
        <Icon of={ArrowCounterClockwise} /> {asked ? 'Waiting for the other player' : 'Rematch'}
      </button>
      <div className="pair">
        <button type="button" className="btn" disabled={busy} onClick={() => move('lobby')}>
          <Icon of={SquaresFour} /> Change game
        </button>
        <button type="button" className="btn" onClick={onLeave}>
          <Icon of={SignOut} /> Leave room
        </button>
      </div>
    </Over>
  );
}

function announce(room, screen) {
  if (!room) return '';
  const them = room.players[1 - room.you]?.name;
  if (screen === 'turn') return `Your turn. ${news(room)}`;
  if (screen === 'wait') return `${them}’s turn. Answer their question.`;
  if (screen === 'secret') return 'Your secret is on screen.';
  if (screen === 'over') return `${room.players[room.game.winner].name} wins.`;
  return them ? `${them} is in the room.` : '';
}

/** Playing in a room, from the door to the last goodbye. App shows this in place of the one-phone game. */
export default function Online({ entry, onExit }) {
  const { seat, room, here, offline, busy, gone, enter, move, leave, putAway } = useRoom();
  const [dealt, setDealt] = useState(0); // the last deal whose animation has been seen
  const [leaving, setLeaving] = useState(false);
  const top = useRef(null);
  const exit = () => {
    play('close');
    putInUrl(null);
    lend(null);
    onExit();
  };
  const goodbye = () => {
    leave();
    exit();
  };

  let screen = 'door';
  if (seat && !room) screen = 'back';
  else if (room?.phase === 'lobby') screen = 'lobby';
  else if (room?.phase === 'over') screen = 'over';
  else if (room) screen = seat.seen === room.deal ? (room.game.current === room.you ? 'turn' : 'wait') : dealt === room.deal ? 'secret' : 'dealing';
  const at = `${screen}${room?.deal ?? ''}${screen === 'turn' || screen === 'wait' ? room.game.turn : ''}`;

  useEffect(() => {
    if (screen !== 'dealing') return undefined;
    play('shuffle');
    const t = setTimeout(() => setDealt(room.deal), DEALING_MS);
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  const [flash, setFlash] = useState('');
  const was = useRef(screen);
  useEffect(() => {
    const from = was.current;
    was.current = screen;
    top.current?.focus({ preventScroll: true });
    if (screen === 'lobby' || screen === 'door') setLeaving(false);
    if (screen === 'over') markPlayed();
    if (screen === 'over' && from !== 'over' && from !== 'back') {
      setLeaving(false);
      play(room.game.winner === room.you ? 'win' : 'lose');
      buzz([30, 60, 30]);
      if (room.you === 0) trackEvent('room_finished', { category: publicId(room.game.categoryId) });
    }
    if (screen === 'wait' && from === 'turn') play(room.game.report?.kind === 'accused' ? 'wrong' : 'close');
    if (screen !== 'turn') {
      setFlash('');
      return undefined;
    }
    if (from === 'wait') play('handoff');
    buzz([20, 60, 20]);
    setFlash(`${news(room)} Your turn!`.trim());
    const t = setTimeout(() => setFlash(''), 3200);
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keeps the screen awake while a room is open: waiting for a friend shouldn't lock the phone.
  useEffect(() => {
    if (!seat || !navigator.wakeLock) return undefined;
    let lock = null;
    let done = false;
    const hold = () => {
      if (document.hidden) return;
      navigator.wakeLock.request('screen').then((l) => (done ? l.release() : (lock = l)), () => {});
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', hold);
      lock?.release();
    };
  }, [!seat]); // eslint-disable-line react-hooks/exhaustive-deps

  const askToLeave = () => {
    play('open');
    setLeaving(true);
  };
  const stay = useCallback(() => {
    play('close');
    setLeaving(false);
  }, []);
  const tools = <TopButtons homeLabel="Home. Leave this room" onHome={askToLeave} />;
  const others = room?.players.length > 1;

  let view;
  if (screen === 'door') view = <Door key={gone} entry={gone ? { how: 'code', code: codeInUrl() ?? entry.code } : entry} enter={enter} busy={busy} gone={gone} onExit={exit} />;
  else if (screen === 'back') {
    view = (
      <div className="screen rays leave">
        <div className="fill middle">
          <Critter p={0} />
          <h1>Back to your room…</h1>
        </div>
        <div className="foot">
          <button type="button" className="btn big plain" onClick={goodbye}>
            <Icon of={House} /> Leave and go home
          </button>
        </div>
      </div>
    );
  } else if (screen === 'lobby') view = <Lobby key={room.you} room={room} here={here} move={move} busy={busy} onLeave={others ? askToLeave : goodbye} />;
  else if (screen === 'dealing') view = <Dealing count={2} categoryName={getCategory(room.game.categoryId).name} />;
  else if (screen === 'secret') view = <Secret room={room} tools={tools} onDone={() => putAway(room.deal)} />;
  else if (screen === 'turn') view = <MyTurn key={at} room={room} move={move} tools={tools} />;
  else if (screen === 'wait') view = <TheirTurn room={room} here={here} tools={tools} />;
  else view = <Finished key={at} room={room} move={move} busy={busy} tools={tools} onLeave={askToLeave} />;

  return (
    <div id="app" className="online" ref={top} tabIndex={-1}>
      <p className="sr-only" role="status" aria-live="polite">
        {announce(room, screen)}
      </p>
      <main
        ref={(el) => {
          if (el) el.inert = leaving || (busy && screen === 'turn'); // one tap, one move
        }}
      >
        {view}
      </main>
      {flash && !leaving && <p className="flash" aria-hidden="true">{flash}</p>}
      {offline && seat && <p className="flash bad" role="status">No connection. Trying again…</p>}
      {leaving && room && (
        <LeaveGame
          p={room.you}
          title="Leave this room?"
          text={others ? `${room.players[1 - room.you].name} stays in the room. ${room.phase === 'game' ? 'This game ends.' : 'You can come back with the same link.'}` : 'The room closes.'}
          stayLabel="Stay"
          onStay={stay}
          onLeave={goodbye}
        />
      )}
    </div>
  );
}
