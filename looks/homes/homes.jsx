/**
 * Sixteen ideas for a simpler Home. Each picks a category in its own way, and the monsters do the showing.
 * With the dev server running: /looks/homes/?n=1 to 16 (add &still to hide the row of numbers).
 */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rammetto-one';
import '@fontsource-variable/figtree';
import '../../src/styles/app.css';
import './homes.css';
import './more.css';
import { Ask, Bungee, Everything, Parade, Wheel } from './more.jsx';
import './others.css';
import { Cards, Code, Decks, Demo, Moon, Who } from './others.jsx';
import { All, Card, N, START, Top, Ways, nth } from './parts.jsx';
import Critter from '../../src/components/Critter.jsx';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { A_TO_Z } from '../../src/data/categories.js';
import { iconOf } from '../../src/data/categoryIcons.js';

/** 1. A monster balances the card on its head. Tap: it ducks, and another one comes up with something else. */
function Sign() {
  const [k, setK] = useState(0);
  const [down, setDown] = useState(false);
  const next = () => {
    if (down) return;
    setDown(true);
    setTimeout(() => { setK(k + 1); setDown(false); }, 260);
  };
  return (
    <div className={cx('screen rays sign', down && 'down')}>
      <Top />
      <button type="button" className="act" onClick={next} aria-label={`${nth(k).name}. Tap for another`}>
        <span className="held" key={k}><Card c={nth(k)} /></span>
        <Critter p={(k + 1) % 4} />
      </button>
      <div className="dark base"><All /><Ways /></div>
    </div>
  );
}

/** 2. A list that spins. A monster rides on the one that's picked. */
function Reel() {
  const box = useRef(null);
  const [at, setAt] = useState(START);
  const H = 76;
  useEffect(() => { box.current.scrollTop = START * H; }, []);
  const spin = () => {
    let to = at;
    while (Math.abs(to - at) < 8) to = Math.floor(Math.random() * N);
    box.current.scrollTo({ top: to * H, behavior: 'smooth' });
  };
  return (
    <div className="screen panel reel">
      <Top />
      <div className="drum">
        <div className="mark" />
        <div className="wheel" ref={box} tabIndex={0} aria-label="Categories" onScroll={(e) => setAt(Math.max(0, Math.min(N - 1, Math.round(e.currentTarget.scrollTop / H))))}>
          {A_TO_Z.map((c, i) => (
            <p key={c.id} data-far={Math.min(3, Math.abs(i - at))}><Icon of={iconOf(c)} /><b className={cx(c.name.length > 13 && 'long')}>{c.name}</b></p>
          ))}
        </div>
        <Critter p={at % 4} key={at % 4} />
      </div>
      <button type="button" className="link" onClick={spin}>Spin it</button>
      <Ways />
    </div>
  );
}

/** 3. A messy pile. Drag the top card off in any direction; monsters lean in from the edges to look. */
function Pile() {
  const [k, setK] = useState(0);
  const [by, setBy] = useState(null); // how far the top card is dragged, or null
  const [gone, setGone] = useState(null);
  const from = useRef(null);
  const toss = (x, y) => {
    if (gone) return;
    const far = 620 / (Math.hypot(x, y) || 1);
    setGone([x * far, y * far]);
    setBy(null);
    setTimeout(() => { setK(k + 1); setGone(null); }, 240);
  };
  const up = () => {
    if (!from.current) return;
    from.current = null;
    if (by && Math.hypot(...by) > 60) toss(...by);
    else if (!by || Math.hypot(...by) < 6) toss(1, -0.25);
    else setBy(null);
  };
  const [x, y] = gone ?? by ?? [0, 0];
  return (
    <div className="screen rays pile">
      <Top />
      <div className="table">
        <Critter p={0} className="w" /><Critter p={3} className="e" />
        {[2, 1, 0].map((d) => (
          <button
            key={k + d}
            type="button"
            className={cx('flat', !d && by && 'held')}
            tabIndex={d ? -1 : 0}
            aria-hidden={d > 0}
            aria-label={`${nth(k).name}. Toss for another`}
            style={d ? { '--r': `${[0, 5, -7][(k + d) % 3]}deg` } : { '--r': `${[0, 5, -7][k % 3] + x / 14}deg`, translate: `${x}px ${y}px` }}
            onPointerDown={(e) => { if (d) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = [e.clientX, e.clientY]; }}
            onPointerMove={(e) => from.current && setBy([e.clientX - from.current[0], e.clientY - from.current[1]])}
            onPointerUp={up}
            onPointerCancel={() => { from.current = null; setBy(null); }}
            onClick={(e) => e.detail === 0 && toss(1, -0.25)}
          >
            <Card c={nth(k + d)} />
          </button>
        ))}
      </div>
      <div className="base"><All /><Ways /></div>
    </div>
  );
}

/** 4. Four monsters, four ideas. Tap the one you like. */
function Four() {
  const [k, setK] = useState(0);
  const [on, setOn] = useState(0);
  return (
    <div className="screen panel four">
      <Top />
      <div className="rooms" role="radiogroup" aria-label="Category">
        {[0, 1, 2, 3].map((p) => (
          <button key={p} type="button" role="radio" aria-checked={on === p} className={`p${p}`} onClick={() => setOn(p)}>
            <b className={cx(nth(k + p).name.length > 13 && 'long')} key={k}>{nth(k + p).name}</b>
            <Critter p={p} />
          </button>
        ))}
      </div>
      <button type="button" className="link" onClick={() => setK(k + 4)}>Four others</button>
      <Ways />
    </div>
  );
}

/** 5. Nothing to pick here: the category comes after you press play. The monsters are just glad you came. */
function First() {
  const [hop, setHop] = useState([0, 0, 0, 0]);
  const [lean, setLean] = useState(0);
  return (
    <div className="screen rays first" onPointerMove={(e) => setLean((e.clientX / window.innerWidth - 0.5) * 8)}>
      <Top />
      <div className="crowd" style={{ '--lean': `${lean}deg` }}>
        {[2, 3, 0, 1].map((p) => (
          <button key={p} type="button" className={`c${p}`} aria-label="Say hello" onClick={() => setHop(hop.map((h, i) => h + (i === p)))}><span key={hop[p]} className={cx(hop[p] > 0 && 'hop')}><Critter p={p} /></span></button>
        ))}
      </div>
      <div className="dark base"><Ways /></div>
    </div>
  );
}

const IDEAS = [Sign, Reel, Pile, Four, First, Ask, Wheel, Everything, Parade, Bungee, Moon, Demo, Who, Code, Decks, Cards];
const q = new URLSearchParams(location.search);

function Homes() {
  const [n, setN] = useState(() => Math.min(IDEAS.length, Math.max(1, +q.get('n') || 1)));
  const Idea = IDEAS[n - 1];
  return (
    <>
      {!q.has('still') && (
        <nav className="pick" aria-label="Ideas">
          {IDEAS.map((_, i) => <button key={i} type="button" aria-pressed={n === i + 1} ref={(el) => el && n === i + 1 && el.scrollIntoView({ inline: 'center', block: 'nearest' })} onClick={() => setN(i + 1)}>{i + 1}</button>)}
        </nav>
      )}
      <Idea key={n} />
    </>
  );
}
createRoot(document.getElementById('root')).render(<Homes />);
