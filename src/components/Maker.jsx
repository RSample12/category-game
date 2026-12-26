import { useCallback, useEffect, useRef, useState } from 'react';
import { CaretLeft, Trash } from '@phosphor-icons/react';
import { COLORS, MAX_CARD, MAX_CARDS, MAX_NAME, MIN_CARDS, addCards, cardProblem, newOwn, splitList, tidy } from '../data/own.js';
import { OWN_ICONS, iconOf } from '../data/categoryIcons.js';
import { getMade, keepMade, removeMade } from '../lib/yours.js';
import { play } from '../lib/sound.js';
import Icon, { Tick } from './Icon.jsx';
import LeaveGame from './LeaveGame.jsx';
import { cx, plural, wordSize } from './shared.jsx';

const COLOR_NAMES = { characters: 'Mint', animals: 'Orange', food: 'Yellow', people: 'Purple', places: 'Blue', movies: 'Pink' };

/** The part of the screen the keyboard leaves free, in px, or null when that's all of it. */
function useKeyboardRoom() {
  const [room, setRoom] = useState(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const on = () => setRoom(vv.scale === 1 && vv.height < window.innerHeight - 120 ? Math.round(vv.height) : null);
    vv.addEventListener('resize', on);
    return () => vv.removeEventListener('resize', on);
  }, []);
  return room;
}

function Look({ own, update, isNew, onBack, onNext, onRemove }) {
  return (
    <div className="screen panel">
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>{isNew ? 'Make a category' : 'Change it'}</h1>
      </header>
      <div className="fill maker">
        <div className="preview" aria-hidden="true">
          <span className={cx('face', own.color)}>
            <span className="art">
              <Icon of={iconOf(own)} />
            </span>
            <b className={cx(own.name.length > 12 && 'long')}>{own.name || '?'}</b>
          </span>
        </div>
        <label>
          <span>Name</span>
          <input
            className="write"
            type="text"
            maxLength={MAX_NAME}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            placeholder="Our family, my class…"
            value={own.name}
            onChange={(e) => update({ name: e.target.value })}
            onBlur={() => update({ name: tidy(own.name) })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
        <div role="radiogroup" aria-labelledby="color">
          <span id="color">Color</span>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c} type="button" role="radio" className={c} aria-checked={c === own.color} aria-label={COLOR_NAMES[c]} onClick={() => { play('select'); update({ color: c }); }}>
                {c === own.color && <Tick />}
              </button>
            ))}
          </div>
        </div>
        <div role="radiogroup" aria-labelledby="picture">
          <span id="picture">Picture</span>
          <div className="pictures">
            {Object.entries(OWN_ICONS).map(([id, glyph]) => (
              <button key={id} type="button" role="radio" aria-checked={id === own.icon} aria-label={id} onClick={() => { play('select'); update({ icon: id }); }}>
                <Icon of={glyph} />
              </button>
            ))}
          </div>
        </div>
        {!isNew && (
          <button type="button" className="btn" onClick={onRemove}>
            <Icon of={Trash} /> Delete this category
          </button>
        )}
      </div>
      <div className="foot dark">
        <button type="button" className="btn big" disabled={!tidy(own.name)} onClick={onNext}>
          {!tidy(own.name) ? 'Give it a name first' : isNew ? 'Next: add cards' : `Next: the ${plural(own.cards.length, 'card')}`}
        </button>
      </div>
    </div>
  );
}

function CardsStep({ own, update, onBack, onDone }) {
  const { cards } = own;
  const [text, setText] = useState('');
  const [at, setAt] = useState(null); // the card being changed, or null while adding
  const [problem, setProblem] = useState(null);
  const input = useRef(null);
  const board = useRef(null);
  const room = useKeyboardRoom();
  const full = cards.length >= MAX_CARDS;

  // The newest card stays in sight.
  useEffect(() => {
    board.current?.children[Math.min(cards.length, MAX_CARDS - 1)]?.scrollIntoView({ block: 'nearest' });
  }, [cards.length, room]);

  const clear = () => {
    setText('');
    setAt(null);
    setProblem(null);
  };
  /** Puts what is typed on its card. False if it can't go there. */
  const put = () => {
    const name = tidy(text);
    if (!name) {
      if (at !== null) clear();
      return true;
    }
    if (at === null) {
      const next = addCards(cards, [name]);
      if (next.problem) {
        setProblem(next.problem);
        return false;
      }
      update({ cards: next.cards });
    } else {
      const wrong = cardProblem(name, cards.filter((_, i) => i !== at));
      if (wrong) {
        setProblem(wrong);
        return false;
      }
      update({ cards: cards.map((c, i) => (i === at ? name : c)) });
    }
    play('tap');
    clear();
    return true;
  };
  const paste = (e) => {
    const names = splitList(e.clipboardData.getData('text')).map(tidy).filter(Boolean);
    if (at !== null || names.length < 2) return; // one name pastes like any text
    e.preventDefault();
    const next = addCards(cards, names);
    if (next.cards.length > cards.length) play('open');
    update({ cards: next.cards });
    clear();
    setProblem(next.problem);
  };
  const remove = () => {
    update({ cards: cards.filter((_, i) => i !== at) });
    play('undo');
    clear();
    input.current?.focus({ preventScroll: true });
  };
  const missing = MIN_CARDS - cards.length;
  const status =
    problem ??
    (missing > 0
      ? `${cards.length} of ${MAX_CARDS}. Add ${cards.length ? `${missing} more` : `at least ${MIN_CARDS}`} to play it.`
      : full
        ? `All ${MAX_CARDS} cards are in. Tap one to change it.`
        : `${cards.length} of ${MAX_CARDS}. Ready to play, or keep adding.`);

  return (
    <div className="screen panel" style={room ? { height: room } : undefined}>
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={() => { put(); onBack(); }}>
          <Icon of={CaretLeft} />
        </button>
        <h1 className={cx('grow', own.name.length > 11 && 'long')}>{own.name}</h1>
        <button type="button" className="btn mint done" disabled={missing > 0} onClick={() => put() && onDone()}>
          Done
        </button>
      </header>
      {(!full || at !== null) && (
        <form
          className="adder"
          onSubmit={(e) => {
            e.preventDefault();
            put();
            input.current?.focus({ preventScroll: true }); // the keyboard stays up for the next one
          }}
        >
          <input
            ref={input}
            className="write"
            type="text"
            maxLength={MAX_CARD}
            autoFocus={cards.length === 0}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint={at === null ? 'next' : 'done'}
            aria-label={at === null ? `Card ${cards.length + 1}` : `Change ${cards[at]}`}
            placeholder={cards.length ? 'Next card' : 'Type a card, or paste a list'}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setProblem(null);
            }}
            onPaste={paste}
          />
          {at !== null && (
            <button type="button" className="square" aria-label={`Remove ${cards[at]}`} onClick={remove}>
              <Icon of={Trash} />
            </button>
          )}
          <button type="submit" className="btn mint">{at === null ? 'Add' : 'Save'}</button>
        </form>
      )}
      <p className={cx('progress', problem && 'wrong')} role="status">
        {status}
      </p>
      <ul className="fill board" style={{ '--rows': Math.ceil(MAX_CARDS / 3) }} ref={board}>
        {Array.from({ length: MAX_CARDS }, (_, i) => (
          <li key={i}>
            {cards[i] ? (
              <button
                type="button"
                className={cx('card', wordSize(cards[i]), i === at && 'now')}
                aria-label={`Change ${cards[i]}`}
                onClick={() => {
                  play('tap');
                  setAt(i);
                  setText(cards[i]);
                  setProblem(null);
                  requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); // the bar may only just be back
                }}
              >
                {cards[i]}
              </button>
            ) : (
              <span className={cx('card slot', i === cards.length && at === null && 'now')} aria-hidden="true">
                {(i === cards.length && at === null && tidy(text)) || i + 1}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Making a category, or changing one: its look, then its cards. Everything is kept as you go, so
 * leaving or a refresh loses nothing. `id` is null for a new one.
 */
export default function Maker({ id, onBack, onDone }) {
  const [own, setOwn] = useState(() => getMade(id) ?? newOwn());
  const [step, setStep] = useState('look');
  const [removing, setRemoving] = useState(false);
  const stay = useCallback(() => setRemoving(false), []);
  const update = (patch) => {
    const next = { ...own, ...patch };
    setOwn(next);
    if (tidy(next.name) || next.cards.length || getMade(next.id)) keepMade({ ...next, name: tidy(next.name) });
  };
  if (removing) {
    return (
      <LeaveGame
        p={0}
        title={`Delete ${own.name || 'this category'}?`}
        text="Its cards go too, and you can’t get them back."
        stayLabel="Keep it"
        stayIcon={null}
        leaveLabel="Delete it"
        leaveIcon={Trash}
        onStay={stay}
        onLeave={() => {
          removeMade(own.id);
          onBack();
        }}
      />
    );
  }
  if (step === 'look') return <Look own={own} update={update} isNew={!id} onBack={onBack} onNext={() => { play('open'); setStep('cards'); }} onRemove={() => { play('open'); setRemoving(true); }} />;
  return <CardsStep own={own} update={update} onBack={() => { play('close'); setStep('look'); }} onDone={() => onDone(own.id)} />;
}
