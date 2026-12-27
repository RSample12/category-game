import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ArrowCounterClockwise, CaretLeft, CaretRight, Cards, CheckCircle, EyeSlash, House, Lock, ShareNetwork, Sliders, SignOut, SquaresFour } from '@phosphor-icons/react';
import { CATEGORIES, getCategory, getItem, lend, publicId } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { ownOf } from '../lib/community.js';
import { duelOf, isAllOnOne, limitOf, midMatch, reducer } from '../game/engine.js';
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
import { Clock, Modes, clockOf, modeOf } from '../components/Players.jsx';
import TopButtons from '../components/TopButtons.jsx';
import Turn, { TimerRing } from '../components/Turn.jsx';
import { cx, minutes, plural, useSettled, wordSize } from '../components/shared.jsx';
import { ask, codeInUrl, markPlayed, putInUrl, roomLink, savedName } from './api.js';
import { useRoom } from './useRoom.js';

const DEALING_MS = 1500;
const CODE_LENGTH = 4;
const TROUBLE = {
  offline: 'No connection. Check your internet and try again.',
  full: 'That room is full.',
  playing: 'They’re in the middle of a game. Try again when it’s over.',
  out: 'Your phone was away, so the others went on without you.',
  gone: 'There’s no open room with that code.',
  busy: 'That didn’t work. Try again.',
  slow: 'That was a lot of tries. Wait a few minutes and try again.',
};
const trouble = (e) => (e ? TROUBLE[e] ?? TROUBLE.busy : '');

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
/** Everyone in the room but this player. Somebody who left stays in `players` until the game is over. */
const othersIn = ({ players, you }) => players.filter((p, i) => i !== you && !p.gone);
const isAway = (here, player) => !!here && !player.gone && !here.includes(player.id);
/** Does this player have a secret in this deal? All against one: only one does. */
const hasSecret = ({ game, you }) => !isAllOnOne(game) || game.round === you;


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
  const [error, setError] = useState(gone);
  const [name, setName] = useState(savedName);
  const hosting = entry.how === 'host';
  const looking = useRef(null);

  const look = useCallback(async (c) => {
    looking.current = c;
    setError(null);
    const answer = await ask({ op: 'look', code: c });
    if (looking.current !== c) return;
    if (answer.error || answer.full || answer.playing) setError(answer.error ?? (answer.full ? 'full' : 'playing'));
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
            <span>{hosting ? 'For 2 to 4, a phone each' : category.blurb}</span>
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
        <Icon of={ShareNetwork} /> {small ? 'Send the link to someone else' : 'Send the link'}
      </button>
      <p className="toast" role="status">{note}</p>
    </>
  );
}

/** Before a game: who's here, what you'll play, and how to get a friend in. */
function Lobby({ room, here, move, busy, onLeave }) {
  const { you, players, code } = room;
  const host = you === 0;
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
  // What a deal would be right now. The modes depend on how many are here.
  const s = { ...room.setup, count: Math.max(2, players.length) };
  const mode = modeOf(s);
  const before = useRef(players.length);
  useEffect(() => {
    if (players.length > before.current) {
      play('handoff');
      buzz(20);
    }
    before.current = players.length;
  }, [players.length]);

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
  if (view === 'mode') {
    const send = ({ type, ...a }) => {
      play('select');
      move('setup', type === 'SET_TIMER' ? { timer: a.seconds } : type === 'SET_CLOCK' ? { clock: a.seconds } : a);
    };
    return (
      <div className="screen panel" key="mode">
        <BackBar title="Set up" onBack={shut} />
        <div className="fill list form">
          <p>{s.count === 2 ? 'These are for 2 players. With 3 or 4 in the room there are other modes.' : `For the ${s.count} of you. With 2 there are other modes.`}</p>
          <Modes s={s} send={send} />
          <Clock key={duelOf(s) === 'speed'} s={s} send={send} />
        </div>
        <div className="foot dark">
          <button type="button" className="btn big" onClick={shut}>Back to the room</button>
        </div>
      </div>
    );
  }
  const spots = Math.min(room.seats, Math.max(2, players.length + 1)); // always one free chair, up to four
  return (
    <div className="screen panel" key="room">
      <BackBar title={host ? 'Your room' : `${players[0].name}’s room`} onBack={onLeave} />
      <div className="fill room">
        {room.left && <p className="say">{room.left} left. Someone else can join with the same link.</p>}
        <Code code={code} />
        <p className="sr-only">The room code is {[...code].join(' ')}</p>
        {players.length < room.seats && <SendLink code={code} small={joined} />}
        <ul className={cx('who', spots > 2 && 'many')} aria-label="Who’s here">
          {Array.from({ length: spots }, (_, p) => (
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
                <b>{players[p]?.name ?? (joined ? 'Free seat' : 'Waiting')}</b>
              )}
              <span>{p === you ? 'You' : !players[p] ? (joined ? 'Use the link' : 'for a friend') : isAway(here, players[p]) ? 'Phone is away' : 'Ready'}</span>
              {host && players[p] && isAway(here, players[p]) && (
                <button type="button" className="btn" aria-label={`Take out ${players[p].name}`} onClick={() => { play('close'); move('out', { id: players[p].id }); }}>
                  Take out
                </button>
              )}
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
        {host && room.seats > 2 ? (
          <button type="button" className="option" onClick={() => { play('open'); setView('mode'); }}>
            <Icon of={mode.icon} />
            <span className="two">
              <span>{mode.blurb}</span>
              <b>{mode.name}</b>
              <span>{clockOf(s)}</span>
            </span>
            <Icon of={Sliders} />
          </button>
        ) : (
          <div className="option plain">
            <Icon of={mode.icon} />
            <span className="two">
              <span>{mode.blurb}</span>
              <b>{mode.name}</b>
              <span>{clockOf(s)}</span>
            </span>
          </div>
        )}
        <p className="say">Ask your questions out loud, together or on a call.</p>
      </div>
      <div className="foot dark">
        {host ? (
          <button type="button" className="btn big" disabled={!joined || busy} onClick={() => move('deal')}>
            <Icon of={Cards} /> {!joined ? 'Deal when a friend joins' : players.length > 2 ? `Deal to all ${players.length}` : 'Deal'}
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
  const one = isAllOnOne(game);
  const first = players[game.current].name;
  const asker = game.targets.findIndex((t, p) => t === you && p !== you);
  const item = getItem(game.categoryId, game.secrets[you]).name;
  const ready = useSettled(room.deal);
  useEffect(() => play('flip'), []);
  return (
    <div className="screen rays reveal">
      <div className="topbar">
        <span className="grow">{one ? `Round ${game.round + 1} of ${game.count}` : game.current === you ? 'You go first' : `${first} goes first`}</span>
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
        <p>Keep it to yourself. {one ? `Everyone will ask you about it, ${first} first. You can peek again any time.` : `${players[asker].name} will ask you about it. You can peek again any time it’s not your turn.`}</p>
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
function news({ game: g, you, players }) {
  const r = g.report;
  if (!r) return '';
  const one = isAllOnOne(g);
  const me = r.p === you;
  const who = me ? 'You' : players[r.p].name;
  const nm = (p) => (p === you ? 'you' : players[p].name);
  const item = r.itemId && getItem(g.categoryId, r.itemId).name;
  if (r.kind === 'left') return `${who} left.`;
  if (r.kind === 'cracked') return `${who} guessed ${item}: ${r.out === you ? 'you’re' : `${nm(r.out)} is`} out!`;
  if (r.kind === 'out') return `${who} guessed ${item}. Wrong, and ${me ? 'you’re' : 'they’re'} out of cards!`;
  if (r.kind === 'accused') return `${who} guessed ${item}. Wrong!${one ? ` ${who} ${me ? 'miss' : 'misses'} a turn.` : ''}`;
  const time = r.timeUp ? 'Time’s up! ' : '';
  return r.count > 0 ? `${time}${who} ruled out ${plural(r.count, 'card')}.` : `${time}${who} ruled nothing out.`;
}

/** Said when nothing has happened yet. */
function opening({ game: g, you, players }) {
  if (isAllOnOne(g)) return g.round === you ? 'Everyone questions you.' : `Everyone against ${players[g.round].name}.`;
  return '';
}

/** The game waits for a phone that is away. With 3 or more, the others can go on without it. */
function Away({ player, room, onOut }) {
  return othersIn(room).length > 1 ? (
    <>
      <p>{player.name}’s phone is away.</p>
      <button type="button" className="btn" onClick={() => onOut(player)}>Play on without</button>
    </>
  ) : (
    <p>{player.name}’s phone is away. They can come back with the same link.</p>
  );
}

/** Ms used of this turn's clock by now: what the server said, and the time since it said so. */
const usedNow = ({ game, at }) => (game.spent ?? 0) + (game.running ? Date.now() - at : 0);

/** While somebody's clock can run out, every phone tells the server when it has. */
function useTimeUp(room, move) {
  const { turn } = room.game;
  const timed = limitOf(room.game) > 0;
  const now = useRef(room);
  now.current = room;
  useEffect(() => {
    if (!timed) return undefined;
    const id = setInterval(() => {
      const { game } = now.current;
      const limit = game.sheet?.type === 'takeover' ? 31000 : limitOf(game) * 1000 + 3500;
      if (usedNow(now.current) > limit) move('time', { turn }, true);
    }, 2000);
    return () => clearInterval(id);
  }, [turn, timed, move]);
}

/**
 * Your turn. Taps stay on this phone; the server gets the turn when it ends, or the guess.
 * The board is the one-phone game's own, playing on a copy of the state without anyone's secret.
 */
function MyTurn({ room, here, move, tools, onOut }) {
  const [s, dispatch] = useReducer(reducer, room, (r) => ({ ...r.game, spent: usedNow(r) }));
  const now = useRef(s);
  now.current = s;
  useTimeUp(room, move);
  const { running } = room.game;
  useEffect(() => {
    if (!running) move('ready', { deal: room.deal }, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const send = useCallback(
    (action) => {
      const { turn, boards, current, sheet, targets } = now.current;
      const on = { turn, target: targets[current] };
      if (action.type === 'END_TURN' || action.type === 'TIME_UP') move('turn', { ...on, out: boards[current].pending, timeUp: action.type === 'TIME_UP' });
      else if (action.type === 'SHEET_CONFIRM') move('guess', { ...on, id: sheet.itemId, out: boards[current].pending });
      else if (action.type === 'TAKEOVER') move('board', { ...on, keep: action.keep });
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
  const target = room.players[room.game.targets[room.you]];
  return <Turn s={s} send={send} tools={tools} note={isAway(here, target) && s.boards[s.current].pending.length === 0 ? <Away player={target} room={room} onOut={onOut} /> : undefined} />;
}

/** Everyone still in and their cards left. For somebody who is out, in place of a board they don't need. */
function Standings({ room }) {
  const { game: g, players } = room;
  const total = getCategory(g.categoryId).items.length;
  return (
    <div className="fill">
      <ul className="race standings" aria-label="Cards left">
        {players.map((x, q) => g.alive[q] && (
          <li key={x.id} className={`p${q}`}>
            <Critter p={q} />
            <span className="who"><FitName text={x.name} maxLines={1} min={11} oneLineFloor={0.5} /></span>
            <span className="track" aria-hidden="true"><i style={{ width: `${(g.cards[q] / total) * 100}%` }} /></span>
            <span className="n">{g.cards[q]} left</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What the bottom of the waiting screen says: how soon it's your turn. */
function whenUp({ game: g, you, players }) {
  if (isAllOnOne(g)) {
    if (g.round === you) return 'This is their board';
    return g.skip[you] ? 'You miss your next turn' : 'Everyone’s board';
  }
  if (!g.alive[you]) return g.rules === 'first' ? 'You’re out, but keep answering' : 'You’re out';
  if (duelOf(g) === 'speed') return `You have ${minutes(g.clock * 1000 - g.used[you])} left`;
  let next = g.current;
  do next = (next + 1) % g.count;
  while (!g.alive[next]);
  return next === you ? 'Your board. You’re up next' : `Your board. ${players[next].name.length > 9 ? 'Someone else' : players[next].name} is up next`;
}

function TheirTurn({ room, here, move, tools, onOut }) {
  const { game: g, you, players, at } = room;
  const p = g.current;
  const them = players[p];
  const target = g.targets[p];
  const { items } = getCategory(g.categoryId);
  const latest = useRef(room);
  latest.current = room;
  const elapsed = useCallback(() => usedNow(latest.current), []);
  useTimeUp(room, move);
  const limit = limitOf(g);
  const choosing = g.sheet?.type === 'takeover';
  const mine = getItem(g.categoryId, g.secrets[you] ?? '')?.name;
  const away = isAway(here, them) ? them : target !== you && isAway(here, players[target]) ? players[target] : null;
  const asked = target === you;
  // Out for good? Then there's nothing left to do with a board. All against one: the board is everybody's.
  const watching = !g.alive[you];
  const said = choosing ? `${them.name} guessed ${getItem(g.categoryId, g.sheet.itemId).name}: ${g.sheet.out === you ? 'you’re' : `${players[g.sheet.out].name} is`} out!` : news(room) || opening(room) || `${them.name} goes first.`;
  return (
    <div className="screen rays turn waiting">
      <header className="turnbar">
        {limit > 0 && !choosing ? <TimerRing key={`${g.turn}${at}`} p={p} seconds={limit} elapsed={elapsed} onUp={() => {}} quiet /> : <Critter p={p} className="alone" />}
        <div className="grow">
          <h1>
            <FitName className="name" text={`${them.name}’s turn`} maxLines={1} min={10} oneLineFloor={0.35} />
          </h1>
          <span>{g.cards[p]} left, turn {g.turn}</span>
        </div>
        {tools}
      </header>
      <div className="controls">
        <p className="news" role="status">{said}</p>
        <div className={cx('tip', !away && !!mine && them.name.length > 8 && 'long')}>
          {away ? (
            <Away player={away} room={room} onOut={onOut} />
          ) : (
            <>
              <p>{choosing ? `${them.name} is picking a board.` : asked ? `Answer ${them.name}’s question.` : `${them.name} is asking ${players[target].name}.`}</p>
              {mine && (asked || !watching) && (
                <PeekButton className={`answerer p${you}`} secretName={mine} label="Hold to peek" owner="Your secret" ariaLabel="Hold to see your secret card" />
              )}
            </>
          )}
        </div>
      </div>
      {watching ? (
        <Standings room={room} />
      ) : (
        <ul className="fill board" aria-label={isAllOnOne(g) ? 'The askers’ board' : 'Your board'} style={{ '--rows': Math.ceil(items.length / 3) }}>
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
      )}
      <div className="foot">
        <p className="next">
          <Icon of={Lock} /> {whenUp(room)}
        </p>
      </div>
    </div>
  );
}

function Finished({ room, here, move, busy, tools, onLeave }) {
  const { game, players, you, again, deal } = room;
  const asked = again.includes(players[you].id);
  const scores = players.map((p) => p.wins);
  const s = { ...game, scores };
  const more = midMatch(game);
  const missing = othersIn(room).filter((p) => !again.includes(p.id));
  const someLeft = players.some((p) => p.gone); // then everybody goes back to the room, to see who still plays
  const next = isAllOnOne(game) ? game.round + 2 : game.rounds[0] + game.rounds[1] + 1;
  const waiting = othersIn(room).filter((p) => again.includes(p.id)).map((p) => p.name);
  const away = asked && missing.filter((p) => isAway(here, p)).map((p) => p.name);
  return (
    <Over s={s} tools={tools}>
      {!someLeft && !asked && waiting.length > 0 && (
        <p className="ready" role="status">
          <Icon of={CheckCircle} /> {list(waiting)} {waiting.length > 1 ? (more ? 'are ready' : 'want a rematch') : more ? 'is ready' : 'wants a rematch'}
        </p>
      )}
      {someLeft ? (
        <button type="button" className="btn big" disabled={busy} onClick={() => move('lobby')}>
          <Icon of={SquaresFour} /> Back to the room
        </button>
      ) : (
        <button type="button" className="btn big" disabled={asked || busy} onClick={() => move('rematch', { deal })}>
          <Icon of={more ? Cards : ArrowCounterClockwise} /> {asked ? (missing.length > 1 ? `Waiting for ${missing.length} others` : 'Waiting for the other player') : more ? `Deal round ${next}` : 'Rematch'}
        </button>
      )}
      {away?.length > 0 && <p role="status">{list(away)}: phone is away</p>}
      <div className="pair">
        {!someLeft && (
          <button type="button" className="btn" disabled={busy} onClick={() => move('lobby')}>
            <Icon of={SquaresFour} /> Change game
          </button>
        )}
        <button type="button" className="btn" onClick={onLeave}>
          <Icon of={SignOut} /> Leave room
        </button>
      </div>
    </Over>
  );
}

function announce(room, screen) {
  if (!room) return '';
  const { players, you, game } = room;
  if (screen === 'turn') return `Your turn. ${news(room)}`;
  if (screen === 'wait') return `${players[game.current].name}’s turn. ${game.targets[game.current] === you ? 'Answer their question.' : `They question ${players[game.targets[game.current]].name}.`}`;
  if (screen === 'secret') return 'Your secret is on screen.';
  if (screen === 'over') return game.tied ? 'It’s a tie.' : `${players[game.winner].name} wins${midMatch(game) ? ' the round' : ''}.`;
  const others = othersIn(room).map((p) => p.name);
  return others.length ? `${list(others)} ${others.length > 1 ? 'are' : 'is'} in the room.` : '';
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
  else if (room) screen = seat.seen === room.deal || (dealt === room.deal && !hasSecret(room)) ? (room.game.current === room.you ? 'turn' : 'wait') : dealt === room.deal ? 'secret' : 'dealing';
  const at = `${screen}${room?.deal ?? ''}${screen === 'turn' || screen === 'wait' ? `${room.game.turn}-${room.game.targets[room.game.current]}${room.game.sheet?.type === 'takeover' ? 'board' : ''}` : ''}`;

  useEffect(() => {
    if (screen !== 'dealing') return undefined;
    play('shuffle');
    const t = setTimeout(() => {
      setDealt(room.deal);
      if (!hasSecret(room)) putAway(room.deal); // nothing to look at: straight on
    }, DEALING_MS);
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
      play(room.game.winner === room.you || room.game.tied?.includes(room.you) ? 'win' : 'lose');
      buzz([30, 60, 30]);
      if (room.you === 0 && !midMatch(room.game)) trackEvent('room_finished', { category: publicId(room.game.categoryId), players: room.game.count, rules: room.game.count > 2 ? room.game.rules : room.game.duel, timer: limitOf(room.game) });
    }
    if (screen === 'wait' && from === 'turn') play(['accused', 'out'].includes(room.game.report?.kind) ? 'wrong' : 'close');
    if (screen !== 'turn') {
      setFlash('');
      return undefined;
    }
    if (from === 'wait') play('handoff');
    buzz([20, 60, 20]);
    if (room.game.sheet?.type === 'takeover') {
      play('win');
      setFlash('');
      return undefined;
    }
    setFlash(`${news(room) || (isAllOnOne(room.game) ? opening(room) : '')} Your turn!`.trim());
    const t = setTimeout(() => setFlash(''), 3200);
    return () => clearTimeout(t);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  // Somebody walked out and the game goes on.
  const absent = room?.game ? room.players.filter((p) => p.gone).length : 0;
  const noted = useRef(0);
  const [bye, setBye] = useState('');
  useEffect(() => {
    const more = absent > noted.current;
    noted.current = absent;
    if (!more || !room.left) return undefined;
    play('close');
    setBye(`${room.left} left. ${screen === 'turn' ? `You question ${room.players[room.game.targets[room.you]].name}.` : 'The game goes on.'}`);
    const t = setTimeout(() => setBye(''), 3600);
    return () => clearTimeout(t);
  }, [absent]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const others = room ? othersIn(room) : [];
  const [outing, setOuting] = useState(null); // whose phone is away, while asking whether to go on without them
  const takeOut = useCallback((player) => {
    play('open');
    setOuting(player);
  }, []);
  const wait = useCallback(() => {
    play('close');
    setOuting(null);
  }, []);
  const asking = outing && screen !== 'lobby' && screen !== 'over' && others.some((p) => p.id === outing.id);
  const stops = room?.game && (others.length < 2 || (isAllOnOne(room.game) && (room.phase === 'game' || midMatch(room.game))));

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
  } else if (screen === 'lobby') view = <Lobby key={room.you} room={room} here={here} move={move} busy={busy} onLeave={others.length ? askToLeave : goodbye} />;
  else if (screen === 'dealing') view = <Dealing one={isAllOnOne(room.game)} count={room.game.count} categoryName={getCategory(room.game.categoryId).name} />;
  else if (screen === 'secret') view = <Secret room={room} tools={tools} onDone={() => putAway(room.deal)} />;
  else if (screen === 'turn') view = <MyTurn key={at} room={room} here={here} move={move} tools={tools} onOut={takeOut} />;
  else if (screen === 'wait') view = <TheirTurn room={room} here={here} move={move} tools={tools} onOut={takeOut} />;
  else view = <Finished key={at} room={room} here={here} move={move} busy={busy} tools={tools} onLeave={askToLeave} />;

  return (
    <div id="app" className="online" ref={top} tabIndex={-1}>
      <p className="sr-only" role="status" aria-live="polite">
        {announce(room, screen)}
      </p>
      <main
        ref={(el) => {
          if (el) el.inert = leaving || !!asking || (busy && screen === 'turn'); // one tap, one move
        }}
      >
        {view}
      </main>
      {(bye || flash) && !leaving && !asking && <p className="flash" aria-hidden="true">{bye || flash}</p>}
      {offline && seat && <p className="flash bad" role="status">No connection. Trying again…</p>}
      {leaving && room && (
        <LeaveGame
          p={room.you}
          title="Leave this room?"
          text={!others.length ? 'The room closes.' : `${list(others.map((p) => p.name))} ${others.length > 1 ? 'stay' : 'stays'} in the room. ${room.phase === 'lobby' || (room.phase === 'over' && !midMatch(room.game)) ? 'You can come back with the same link.' : stops ? 'This game ends.' : 'They play on without you.'}`}
          stayLabel="Stay"
          onStay={stay}
          onLeave={goodbye}
        />
      )}
      {asking && !leaving && (
        <LeaveGame
          p={room.players.findIndex((p) => p.id === outing.id)}
          title={`Go on without ${outing.name}?`}
          text={isAllOnOne(room.game) ? 'This game ends, and the rest of you go back to the room.' : 'They’re out of this game. They can join again after it.'}
          leaveLabel={`Go on without ${outing.name.length > 9 ? 'them' : outing.name}`}
          leaveIcon={SignOut}
          stayLabel="Wait a bit more"
          onStay={wait}
          onLeave={() => {
            move('out', { id: outing.id });
            setOuting(null);
          }}
        />
      )}
    </div>
  );
}
