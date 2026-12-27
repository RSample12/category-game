import { useEffect, useRef, useState } from 'react';
import { CaretRight, Cards, ShareNetwork, Sliders } from '@phosphor-icons/react';
import Critter from '../components/Critter.jsx';
import Icon from '../components/Icon.jsx';
import Inside from '../components/Inside.jsx';
import Picker from '../components/Picker.jsx';
import { Clock, Modes, clockOf, modeOf } from '../components/Players.jsx';
import { cx } from '../components/shared.jsx';
import { CATEGORIES, getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { duelOf } from '../game/engine.js';
import { ownOf } from '../lib/community.js';
import { buzz } from '../lib/haptics.js';
import { shareLink } from '../lib/share.js';
import { play } from '../lib/sound.js';
import { roomLink } from './api.js';
import { BackBar, Code } from './parts.jsx';
import { isAway } from './room.js';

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
export default function Lobby({ room, here, move, busy, onLeave }) {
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
