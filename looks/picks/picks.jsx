/**
 * Eight versions of the two Home ideas that were liked best in looks/homes: the big cards (16) and the code first (14).
 * 1 to 4 are cards, 5 to 7 are codes, 8 is both.
 * With the dev server running: /looks/picks/?n=1 to 8 (add &still to hide the row of numbers).
 */
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rammetto-one';
import '@fontsource-variable/figtree';
import { ArrowsClockwise, CaretLeft, DotsThree } from '@phosphor-icons/react';
import '../../src/styles/app.css';
import '../homes/homes.css';
import '../homes/more.css';
import '../homes/others.css';
import './picks.css';
import Critter from '../../src/components/Critter.jsx';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { iconOf } from '../../src/data/categoryIcons.js';
import { All, Title, nth } from '../homes/parts.jsx';

const Head = () => <header className="hero line"><button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button><Title /></header>;
const Go = ({ children, className, ...rest }) => <button type="button" className={cx('btn big', className)} {...rest}>{children}</button>;

/** The category you'd play, and a button that swaps it for another. */
function Pick({ k, onNext }) {
  const c = nth(k);
  return (
    <button type="button" className="y-pick" onClick={onNext} aria-label={`${c.name}. Tap for another`}>
      <span className={c.themes[0]} key={k}><Icon of={iconOf(c)} /></span><b>{c.name}</b><ArrowsClockwise weight="bold" aria-hidden="true" />
    </button>
  );
}

const SIZE = 5;
const clean = (t) => t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, SIZE);
/** Five boxes over one hidden field. */
function Boxes({ code, setCode, peek = true, onFocus }) {
  return (
    <label className="y-boxes">
      {Array.from({ length: SIZE }, (_, i) => (
        <span key={i} className={cx('x-box', code[i] && 'x-has', i === code.length && 'x-now')}>{peek && <Critter p={i % 4} />}<b>{code[i] ?? ''}</b></span>
      ))}
      <input value={code} aria-label="Room code" autoComplete="off" autoCapitalize="characters" spellCheck="false" onFocus={onFocus} onChange={(e) => setCode(clean(e.target.value))} />
    </label>
  );
}

const Crowd = () => <div className="y-crowd" aria-hidden="true"><Critter p={3} /><Critter p={0} /><Critter p={2} /></div>;
const BigHead = () => <header className="hero"><button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button><Title /></header>;

/** 1. Cards tucked behind each other like a wallet. Tap a tab and that card slides open. */
function Wallet() {
  const [open, setOpen] = useState(0);
  const [k, setK] = useState(0);
  const [code, setCode] = useState('');
  const pick = <Pick k={k} onNext={() => setK(k + 1)} />;
  const cards = [
    ['x-coral', 'One phone', <><Critter p={2} /><Critter p={1} /></>, <>{pick}<Go>Play</Go></>],
    ['x-yellow', 'Host a room', <><Critter p={3} /><Critter p={0} /><Critter p={2} /></>, <>{pick}<Go>Get a code</Go></>],
    ['x-mint', 'Join a room', null, <><Boxes code={code} setCode={setCode} /><Go disabled={code.length < SIZE}>Join</Go><Crowd /></>],
  ];
  return (
    <div className="screen panel y-wallet">
      <Head />
      <div className="y-stack">
        {cards.map(([color, name, art, does], i) => (
          <section key={name} className={cx('y-tab', color, open === i && 'y-open')}>
            <button type="button" className="y-name" aria-expanded={open === i} onClick={() => setOpen(i)}>{name}</button>
            <div className="y-in" inert={open === i ? undefined : ''}><div className="y-art" aria-hidden="true">{art}</div>{does}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** 2. The whole screen is two halves. Tap one and it takes over; the other waits at the edge. */
function Halves() {
  const [open, setOpen] = useState(null);
  const [k, setK] = useState(0);
  const halves = [
    ['x-coral', 'One phone', 'Pass it back and forth.', [2, 1], <Go key="a">Play</Go>],
    ['x-mint', 'Online', 'Everyone on their own phone.', [3, 0], <div className="pair" key="b"><Go>Host</Go><Go>Join</Go></div>],
  ];
  return (
    <div className="screen y-halves">
      <Head />
      {halves.map(([color, name, line, who, does], i) => (
        <section key={name} className={cx('y-half', color, open === i && 'y-open', open === 1 - i && 'y-shut')}>
          <button type="button" className="y-hit" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}><b>{name}</b><span>{line}</span></button>
          <div className="y-duo" aria-hidden="true">{who.map((p) => <Critter key={p} p={p} />)}</div>
          {open === i && <div className="y-does"><Pick k={k} onNext={() => setK(k + 1)} />{does}</div>}
        </section>
      ))}
    </div>
  );
}

/** 3. Nothing opens: every tile is a button. The category sits on top because the others use it. */
function Tiles() {
  const [k, setK] = useState(0);
  const c = nth(k);
  return (
    <div className="screen panel y-tiles">
      <Head />
      <div className="y-grid">
        <button type="button" className="y-tile y-cat x-yellow" onClick={() => setK(k + 1)} aria-label={`${c.name}. Tap for another`}>
          <b className={cx(c.name.length > 13 && 'long')}>{c.name}</b><span><ArrowsClockwise weight="bold" /> Another</span><i key={k}><Icon of={iconOf(c)} /></i>
        </button>
        <button type="button" className="y-tile y-one x-coral"><b>One phone</b><span>Pass it back and forth.</span><i><Critter p={2} /><Critter p={1} /></i></button>
        <button type="button" className="y-tile y-host x-mint"><b>Host</b><span>Get a code.</span><i><Critter p={0} /></i></button>
        <button type="button" className="y-tile y-join y-lilac"><b>Join</b><span>Type a code.</span><i><Critter p={3} /></i></button>
      </div>
      <All />
    </div>
  );
}

/** 4. Two tall cards. The one you tap grows until it is the next screen. */
function Grow() {
  const [open, setOpen] = useState(null);
  const [from, setFrom] = useState('');
  const [k, setK] = useState(0);
  const [code, setCode] = useState('');
  const box = useRef(null);
  const grow = (e, i) => {
    const a = e.currentTarget.getBoundingClientRect();
    const b = box.current.getBoundingClientRect();
    setFrom(`inset(${a.top - b.top}px ${b.right - a.right}px ${b.bottom - a.bottom}px ${a.left - b.left}px round 28px)`);
    setOpen(i);
  };
  const cards = [['x-coral', 'One phone', [2, 1]], ['x-mint', 'Online', [3, 0]]];
  return (
    <div className="screen rays y-grow" ref={box}>
      <BigHead />
      <div className="y-two">
        {cards.map(([color, name, who], i) => (
          <button key={name} type="button" className={cx('y-tall', color)} onClick={(e) => grow(e, i)}><b>{name}</b><i>{who.map((p) => <Critter key={p} p={p} />)}</i></button>
        ))}
      </div>
      <All />
      {open !== null && (
        <section className={cx('y-full', cards[open][0])} style={{ '--from': from }}>
          <button type="button" className="y-back" onClick={() => setOpen(null)}><CaretLeft weight="bold" aria-hidden="true" />{cards[open][1]}</button>
          {open === 1 && <div className="y-part"><p>Got a code?</p><Boxes code={code} setCode={setCode} /><Go disabled={code.length < SIZE}>Join</Go></div>}
          <div className="y-duo" aria-hidden="true">{cards[open][2].map((p) => <Critter key={p} p={p} />)}</div>
          <div className="y-part y-end"><Pick k={k} onNext={() => setK(k + 1)} /><Go>{open ? 'Host a room' : 'Play'}</Go></div>
        </section>
      )}
    </div>
  );
}

/** What everyone without a code needs: a category and two buttons. */
function NoCode({ title = 'No code? Start a game.' }) {
  const [k, setK] = useState(0);
  return <div className="y-nocode"><p>{title}</p><Pick k={k} onNext={() => setK(k + 1)} /><div className="pair"><Go>One phone</Go><Go className="mint">Host</Go></div></div>;
}

/** 5. Every letter is a monster that stretches up from the bottom with the letter on its belly. */
function Tall() {
  const [code, setCode] = useState('');
  const full = code.length === SIZE;
  return (
    <div className="screen rays y-tallest">
      <Head />
      <p className="y-ask">{full ? 'That’s the one!' : 'Got a code?'}</p>
      <label className="y-necks">
        {Array.from({ length: SIZE }, (_, i) => (
          <span key={i} className={cx(`y-neck y-n${i % 4}`, code[i] && 'y-up', i === code.length && 'y-now')}><i><Critter p={i % 4} /></i><b>{code[i] ?? ''}</b></span>
        ))}
        <input value={code} aria-label="Room code" autoComplete="off" autoCapitalize="characters" spellCheck="false" onChange={(e) => setCode(clean(e.target.value))} />
      </label>
      {full ? <div className="y-nocode"><Go className="mint">Join the room</Go><button type="button" className="link" onClick={() => setCode('')}>Clear it</button></div> : <NoCode />}
    </div>
  );
}

/** 6. The code goes on a ticket. Join, and the stub tears off. */
function Ticket() {
  const [code, setCode] = useState('');
  const [torn, setTorn] = useState(false);
  const change = (c) => { setCode(c); setTorn(false); };
  return (
    <div className="screen rays y-door">
      <BigHead />
      <div className="y-hold">
        <div className={cx('y-ticket', torn && 'y-torn')}>
          <div className="y-main"><p>{torn ? 'You’re in!' : 'Got a code?'}</p><Boxes code={code} setCode={change} peek={false} /></div>
          <button type="button" className="y-stub" disabled={code.length < SIZE} onClick={() => setTorn(true)}>Join the room</button>
        </div>
        <div className="y-crew" aria-hidden="true"><Critter p={2} /><Critter p={0} /><Critter p={1} /></div>
      </div>
      <NoCode />
    </div>
  );
}

/** 7. The other way round: starting a game is the main thing, and the code waits at the bottom until it's tapped. */
function Drawer() {
  const [up, setUp] = useState(false);
  const [code, setCode] = useState('');
  const [k, setK] = useState(0);
  const c = nth(k);
  return (
    <div className="screen panel y-drawer">
      <Head />
      <div className="y-start" inert={up ? '' : undefined}>
        <button type="button" className={cx('y-big', c.themes[0])} onClick={() => setK(k + 1)} aria-label={`${c.name}. Tap for another`}>
          <b className={cx(c.name.length > 13 && 'long')}>{c.name}</b><Icon of={iconOf(c)} key={k} /><span><ArrowsClockwise weight="bold" /> Another</span>
        </button>
        <div className="pair"><Go>One phone</Go><Go className="mint">Host</Go></div>
      </div>
      <section className={cx('y-tray', up && 'y-up')}>
        <button type="button" className="y-pull" aria-expanded={up} onClick={() => setUp(!up)}>Got a code?</button>
        <Boxes code={code} setCode={setCode} onFocus={() => setUp(true)} />
        {up && <><Go className="mint" disabled={code.length < SIZE}>Join the room</Go><button type="button" className="link" onClick={() => setUp(false)}>Never mind</button><Crowd /></>}
      </section>
    </div>
  );
}

/** 8. Both ideas at once: one card to join with the code already on it, one to start. */
function Both() {
  const [open, setOpen] = useState(1);
  const [code, setCode] = useState('');
  const [k, setK] = useState(0);
  return (
    <div className="screen panel y-both">
      <Head />
      <div className="y-pairs">
        <section className={cx('y-card x-mint', open === 0 && 'y-open')}>
          <button type="button" className="y-name" aria-expanded={open === 0} onClick={() => setOpen(0)}>Got a code?</button>
          <Boxes code={code} setCode={setCode} onFocus={() => setOpen(0)} />
          {open === 0 && <Go disabled={code.length < SIZE}>Join the room</Go>}
        </section>
        <section className={cx('y-card x-coral', open === 1 && 'y-open')}>
          <button type="button" className="y-name" aria-expanded={open === 1} onClick={() => setOpen(1)}>Start a game</button>
          <div className="y-duo" aria-hidden="true"><Critter p={2} /><Critter p={1} /></div>
          {open === 1 && <><Pick k={k} onNext={() => setK(k + 1)} /><div className="pair"><Go>One phone</Go><Go>Host</Go></div></>}
        </section>
      </div>
      <All />
    </div>
  );
}

const IDEAS = [Wallet, Halves, Tiles, Grow, Tall, Ticket, Drawer, Both];
const q = new URLSearchParams(location.search);

function Picks() {
  const [n, setN] = useState(() => Math.min(IDEAS.length, Math.max(1, +q.get('n') || 1)));
  const Idea = IDEAS[n - 1];
  return (
    <>
      {!q.has('still') && <nav className="pick" aria-label="Versions">{IDEAS.map((_, i) => <button key={i} type="button" aria-pressed={n === i + 1} onClick={() => setN(i + 1)}>{i + 1}</button>)}</nav>}
      <Idea key={n} />
    </>
  );
}
createRoot(document.getElementById('root')).render(<Picks />);
