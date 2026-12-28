/** Ideas 6 to 10 for Home. See homes.jsx. */
import { useRef, useState } from 'react';
import { CaretRight, DotsThree } from '@phosphor-icons/react';
import Critter from '../../src/components/Critter.jsx';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { A_TO_Z } from '../../src/data/categories.js';
import { iconOf } from '../../src/data/categoryIcons.js';
import { All, Card, Title, Ways, nth } from './parts.jsx';

const More = () => <button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button>;

/** 6. One monster fills the screen and makes a suggestion. Say no and another one tries. */
export function Ask() {
  const [k, setK] = useState(0);
  const p = (k + 2) % 4;
  return (
    <div className={`screen ask-me p${p}`}>
      <header className="hero line"><More /><Title /></header>
      <div className="say-it" key={k}><span>How about</span><b className={cx(nth(k).name.length > 13 && 'long')}>{nth(k).name}?</b></div>
      <Critter p={p} key={`c${k}`} />
      <div className="foot base"><div className="pair"><button type="button" className="btn big nah" onClick={() => setK(k + 1)}>Nah</button><button type="button" className="btn big yes">Let’s play</button></div></div>
    </div>
  );
}

const SLICE = 36;
/** 7. A prize wheel with a monster in the middle. Every spin puts ten new categories on it. */
export function Wheel() {
  const [turn, setTurn] = useState(0); // in slices
  const [base, setBase] = useState(0);
  const [busy, setBusy] = useState(false);
  const top = (((-turn) % 10) + 10) % 10; // the slice under the pointer
  const c = nth(base + top);
  const spin = () => {
    if (busy) return;
    setBusy(true);
    setTurn(turn - 20 - 1 - Math.floor(Math.random() * 9));
    setTimeout(() => setBase((b) => b + 10), 500); // too fast to see
    setTimeout(() => setBusy(false), 2500);
  };
  return (
    <div className={cx('screen rays prize', busy && 'busy')}>
      <header className="hero"><More /><Title /></header>
      <button type="button" className="spinner" onClick={spin} aria-label={`${c.name}. Tap to spin`}>
        <b className={cx('won', c.name.length > 13 && 'long')} aria-live="polite">{busy ? '…' : c.name}</b>
        <span className="disc" style={{ transform: `rotate(${turn * SLICE}deg)` }}>
          {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ rotate: `${i * SLICE}deg` }}><Icon of={iconOf(nth(base + i))} /></i>)}
        </span>
        <Critter p={1} />
      </button>
      <div className="base dark"><p className="link">Tap the wheel to spin it</p><Ways /></div>
    </div>
  );
}

/** 8. Home is the list. Monsters look out from behind the tiles, and the play buttons come up once something is picked. */
export function Everything() {
  const [on, setOn] = useState(null);
  return (
    <div className="screen panel whole-list">
      <div className="fill">
        <header className="hero line"><More /><Title /></header>
        <div className="shelf">
          {A_TO_Z.map((c, i) => (
            <button key={c.id} type="button" aria-pressed={on === i} onClick={() => setOn(on === i ? null : i)}>
              {i % 3 === [1, 0, 2, 1, 2, 0][Math.floor(i / 3) % 6] && <Critter p={Math.floor(i / 3) % 4} />}
              <span className={c.themes[0]}><Icon of={iconOf(c)} /></span>{c.name}
            </button>
          ))}
        </div>
      </div>
      {on !== null && <div className="dark rise"><p className="link">{A_TO_Z[on].name}</p><Ways /></div>}
    </div>
  );
}

/** 9. The monsters march past with a category each. Catch one: the parade stops. */
export function Parade() {
  const [got, setGot] = useState(null);
  const row = (from, back) => (
    <div className={cx('march', back && 'rev')}>
      {Array.from({ length: 16 }, (_, i) => {
        const k = from + (i % 8);
        return (
          <button key={i} type="button" tabIndex={i > 7 ? -1 : 0} aria-hidden={i > 7} aria-pressed={got === k} onClick={() => setGot(got === k ? null : k)}>
            <span className="carry"><Card c={nth(k)} /></span><Critter p={(k + (back ? 1 : 0)) % 4} />
          </button>
        );
      })}
    </div>
  );
  return (
    <div className={cx('screen rays parade', got !== null && 'caught')}>
      <header className="hero line"><More /><Title /></header>
      <div className="street">{row(0)}{row(8, true)}</div>
      <div className="base dark">{got === null ? <><p className="link wait">Catch one you like</p><All /></> : <Ways />}</div>
    </div>
  );
}

/** 10. A monster hangs from the top with a card. Pull it down, let go, and it springs back with another. */
export function Bungee() {
  const [k, setK] = useState(0);
  const [y, setY] = useState(null); // how far it's pulled, or null
  const [up, setUp] = useState(false);
  const from = useRef(null);
  const next = () => {
    if (up) return;
    setUp(true);
    setTimeout(() => { setK((n) => n + 1); setUp(false); }, 260);
  };
  const end = (go) => {
    if (from.current === null) return;
    from.current = null;
    if (go && (y === null || y < 6 || y > 50)) next();
    setY(null);
  };
  return (
    <div className="screen panel bungee">
      <More />
      <div className="sky">
        <button
          type="button"
          className={cx('hang', y !== null && 'held-on', up && 'up')}
          style={{ '--y': `${y ?? 0}px`, '--s': 1 + (y ?? 0) / 190 }}
          aria-label={`${nth(k).name}. Pull for another`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = e.clientY; }}
          onPointerMove={(e) => from.current !== null && setY(Math.max(0, Math.min(110, (e.clientY - from.current) * 0.7)))}
          onPointerUp={() => end(true)}
          onPointerCancel={() => end(false)}
          onClick={(e) => e.detail === 0 && next()}
        >
          <span className="body"><Critter p={(k + 3) % 4} /></span><span className="carry"><Card c={nth(k)} /></span>
        </button>
      </div>
      <header className="hero"><Title /></header>
      <button type="button" className="link">See all 40 <CaretRight weight="bold" aria-hidden="true" /></button>
      <Ways />
    </div>
  );
}
