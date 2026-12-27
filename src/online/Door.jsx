import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, CaretLeft, House } from '@phosphor-icons/react';
import Critter from '../components/Critter.jsx';
import FitName from '../components/FitName.jsx';
import Icon from '../components/Icon.jsx';
import { cx } from '../components/shared.jsx';
import { getCategory, publicId } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { trackEvent } from '../lib/analytics.js';
import { ownOf } from '../lib/community.js';
import { play } from '../lib/sound.js';
import { ask, savedName } from './api.js';
import { BackBar, CODE_LENGTH, Code } from './parts.jsx';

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
export default function Door({ entry, enter, busy, gone, onExit }) {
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
