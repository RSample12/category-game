/**
 * Ideas 11 to 16 for Home, each borrowing what one kind of game does well with its own first screen:
 * a place (Krillion), a host who explains (Akinator), choosing who you are (Gartic Phone, skribbl.io),
 * the room code first (jackbox.tv), a shelf of decks (Heads Up!) and big colour cards (NYT Games).
 * Ideas only: nothing of theirs is copied here. See homes.jsx.
 */
import { useState } from 'react';
import { CaretLeft, CaretRight, DotsThree } from '@phosphor-icons/react';
import Critter from '../../src/components/Critter.jsx';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { A_TO_Z } from '../../src/data/categories.js';
import { iconOf } from '../../src/data/categoryIcons.js';
import { All, Title, Ways, nth } from './parts.jsx';

const Head = () => <header className="hero line"><button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button><Title /></header>;
const Go = ({ children = 'Play', ...rest }) => <button type="button" className="btn big" {...rest}>{children}</button>;

/** 11. A place: a hill at night. The category is the moon. Tap it: it sets, and another one rises. */
export function Moon() {
  const [k, setK] = useState(0);
  const [set, setSet] = useState(false);
  const next = () => {
    if (set) return;
    setSet(true);
    setTimeout(() => { setK(k + 1); setSet(false); }, 420);
  };
  const c = nth(k);
  return (
    <div className="screen x-moon">
      <Head />
      <div className="x-sky">
        <button type="button" key={k} className={cx('x-disc', c.themes[0], set && 'x-set')} onClick={next} aria-label={`${c.name}. Tap for another`}>
          <Icon of={iconOf(c)} /><b className={cx(c.name.length > 13 && 'long')}>{c.name}</b>
        </button>
        <i className="x-far" /><Critter p={2} /><Critter p={0} /><i className="x-near" /><Critter p={1} />
      </div>
      <div className="x-ground"><Go /><div className="x-small"><button type="button">Play online</button><button type="button">See all 40</button></div></div>
    </div>
  );
}

const TALK = [['Is it a small dog?', 'Nope!'], ['Does it have long hair?', 'Yes!'], ['Would it pull a sled?', 'Yes!'], ['Siberian Husky!', 'You got me!']];
/** 12. Two monsters play a round in front of you. Every tap is the next question, so nobody has to read rules. */
export function Demo() {
  const [n, setN] = useState(0);
  const [q, a] = TALK[n];
  return (
    <div className="screen rays x-demo">
      <Head />
      <button type="button" className="x-play" onClick={() => setN((n + 1) % TALK.length)} aria-label="Next question">
        <span className="x-side"><Critter p={0} /><span className="x-bub" key={q}>{q}</span></span>
        <span className="x-side x-ans"><span className="x-bub" key={`${n}${a}`}>{a}</span><Critter p={1} /></span>
        <span className="x-steps" aria-hidden="true">{TALK.map((_, i) => <i key={i} className={cx(i <= n && 'x-on')} />)}</span>
      </button>
      <p className="x-pitch">Everyone’s got a secret.<br />Guess theirs first.</p>
      <div className="base"><Ways /></div>
    </div>
  );
}

const NAMES = ['Uno', 'Grump', 'Gasp', 'Wink'];
/** 13. First, who are you? Flip through the monsters, type a name, go. */
export function Who() {
  const [p, setP] = useState(0);
  const [name, setName] = useState('');
  const turn = (d) => setP((p + d + 4) % 4);
  return (
    <div className={`screen x-who p${p}`}>
      <Head />
      <div className="x-stage">
        <button type="button" aria-label="Previous monster" onClick={() => turn(-1)}><CaretLeft weight="bold" /></button>
        <Critter p={p} key={p} />
        <button type="button" aria-label="Next monster" onClick={() => turn(1)}><CaretRight weight="bold" /></button>
      </div>
      <label className="x-name"><span>Who are you?</span><input value={name} placeholder={NAMES[p]} maxLength={10} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
      <div className="foot"><div className="pair"><Go>One phone</Go><button type="button" className="btn big x-white">Online</button></div></div>
    </div>
  );
}

const SIZE = 5;
/** 14. The code comes first, for everyone who was just told one. A monster pops up behind every letter. */
export function Code() {
  const [code, setCode] = useState('');
  const full = code.length === SIZE;
  return (
    <div className="screen rays x-code">
      <header className="hero"><button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button><Title /></header>
      <label className="x-boxes">
        <span>Got a code?</span>
        <span className="x-row">
          {Array.from({ length: SIZE }, (_, i) => (
            <span key={i} className={cx('x-box', code[i] && 'x-has', i === code.length && 'x-now')}><Critter p={i % 4} /><b>{code[i] ?? ''}</b></span>
          ))}
        </span>
        <input value={code} aria-label="Room code" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={SIZE} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
      </label>
      <button type="button" className="btn big mint x-join" disabled={!full}>Join the room</button>
      <div className="x-or">
        <p>No code? Start a game.</p>
        <Ways />
      </div>
    </div>
  );
}

/** 15. A shelf of decks with covers worth picking up. Tap one and it slides off the shelf. */
export function Decks() {
  const [on, setOn] = useState(null);
  return (
    <div className="screen x-shelf">
      <div className="fill">
        <Head />
        <div className="x-decks">
          {A_TO_Z.map((c, i) => (
            <button key={c.id} type="button" className={c.themes[0]} aria-pressed={on === i} onClick={() => setOn(on === i ? null : i)}>
              <span className="x-cover"><b className={cx(c.name.length > 13 && 'long')}>{c.name}</b><Icon of={iconOf(c)} />{i % 3 === 0 && <Critter p={(i / 3) % 4} />}</span>
            </button>
          ))}
        </div>
      </div>
      {on !== null && <div className="dark rise"><p className="link">{A_TO_Z[on].name}</p><Ways /></div>}
    </div>
  );
}

/** 16. Three big cards, one open at a time. The open one has its button; the others wait. */
export function Cards() {
  const [open, setOpen] = useState(0);
  const [k, setK] = useState(0);
  const cards = [
    { color: 'x-coral', name: 'One phone', line: 'Pass it back and forth.', art: <><Critter p={2} /><Critter p={1} /></>, does: <Go>Play</Go> },
    { color: 'x-mint', name: 'Online', line: 'Everyone on their own phone.', art: <><Critter p={3} /><Critter p={0} /></>, does: <div className="pair"><Go>Host</Go><Go>Join</Go></div> },
    { color: 'x-yellow', name: 'Tonight’s pick', line: `${nth(k).name}. 21 cards.`, art: <Icon of={iconOf(nth(k))} />, does: <div className="pair"><Go onClick={() => setK(k + 1)}>Another</Go><Go>Play it</Go></div> },
  ];
  return (
    <div className="screen panel x-cards">
      <Head />
      <div className="x-stack">
        {cards.map((c, i) => (
          <section key={c.name} className={cx('x-card', c.color, open === i && 'x-open')}>
            <button type="button" className="x-top" aria-expanded={open === i} onClick={() => setOpen(i)}><b>{c.name}</b><span>{c.line}</span></button>
            <div className="x-art" aria-hidden="true">{c.art}</div>
            {open === i && <div className="x-does">{c.does}</div>}
          </section>
        ))}
      </div>
      <All />
    </div>
  );
}
