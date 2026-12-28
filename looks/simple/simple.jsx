/**
 * Still pictures of the live game with less on each screen, in two strengths: "tidy" and "bare".
 * With the dev server running: /looks/simple/?s=home&v=tidy (home, categories, setup, pass, turn; tidy, bare).
 */
import { createRoot } from 'react-dom/client';
import { CaretLeft, CaretRight, DotsThree, Fingerprint, House, MagnifyingGlass, Plus, Sword } from '@phosphor-icons/react';
import '@fontsource/rammetto-one';
import '@fontsource-variable/figtree';
import '../../src/styles/app.css';
import './simple.css';
import Critter from '../../src/components/Critter.jsx';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { A_TO_Z, getCategory } from '../../src/data/categories.js';
import { iconOf } from '../../src/data/categoryIcons.js';

const dogs = getCategory('dogs');
const at = A_TO_Z.indexOf(dogs);
const OUT = [1, 4, 6, 9, 13];

const Title = () => (
  <h1>{['Guess', 'work'].map((w) => <span key={w}>{[...w].map((l, i) => <i key={i}>{l}</i>)}</span>)}</h1>
);
const Line = ({ of = [0, 1, 2, 3] }) => <div className="lineup">{of.map((p) => <Critter key={p} p={p} />)}</div>;
const More = ({ of = DotsThree }) => <span className="ghost">{of === DotsThree ? <DotsThree className="icon" weight="bold" /> : <Icon of={of} />}</span>;
const Big = ({ children, mint }) => <button className={cx('btn big', mint && 'mint')}>{children}</button>;
const Face = ({ c, side = '' }) => (
  <div className={cx('slab', side, c.themes[0])}><span><Icon of={iconOf(c)} /></span><b>{c.name}</b></div>
);
const Row = () => <div className="slabs"><Face c={A_TO_Z[at - 1]} side="l" /><Face c={dogs} /><Face c={A_TO_Z[at + 1]} side="r" /></div>;
const Grid = () => (
  <div className="board" style={{ '--rows': 7 }}>
    {dogs.items.map(({ name: n }, i) => <button key={n} className={cx('card', OUT.includes(i) && 'gone', n.length > 15 && 'sm')}>{n}</button>)}
  </div>
);

const SCREENS = {
  home: {
    tidy: () => (
      <div className="screen rays home">
        <header className="hero"><div className="topbar"><span className="grow" /><More /></div><Title /><Line /></header>
        <section className="fill sheet"><Row /><p className="link">See all 40 <CaretRight weight="bold" /></p></section>
        <div className="foot dark"><div className="pair"><Big>One phone</Big><Big mint>Online</Big></div></div>
      </div>
    ),
    bare: () => (
      <div className="screen rays home bare">
        <header className="hero"><div className="topbar"><More /><span className="grow" /><More of={MagnifyingGlass} /></div><Title /></header>
        <div className="fill stage"><Line of={[0, 1]} /><Row /></div>
        <div className="foot"><Big>Play</Big></div>
      </div>
    ),
  },
  categories: {
    tidy: () => (
      <div className="screen panel">
        <div className="topbar"><More of={CaretLeft} /><h1 className="ttl grow">Categories</h1><More of={MagnifyingGlass} /></div>
        <div className="chips">{['All', 'Yours', 'Animals', 'Characters', 'Food', 'Fun'].map((t, i) => <span key={t} className={cx(!i && 'on')}>{t}</span>)}</div>
        <div className="fill list"><div className="cats">{A_TO_Z.slice(0, 20).map((c) => <button key={c.id}><Icon of={iconOf(c)} /><span>{c.name}</span></button>)}</div></div>
      </div>
    ),
    bare: () => (
      <div className="screen panel">
        <div className="fill list"><div className="topbar flat"><h1 className="ttl grow">Pick one</h1><More of={CaretLeft} /></div>
          <div className="tiles">{A_TO_Z.slice(0, 21).map((c) => <button key={c.id}><span className={c.themes[0]}><Icon of={iconOf(c)} /></span>{c.name}</button>)}</div>
        </div>
        <div className="seek"><Icon of={MagnifyingGlass} /> Search</div>
      </div>
    ),
  },
  setup: {
    tidy: () => (
      <div className="screen panel">
        <div className="topbar"><More of={CaretLeft} /><h1 className="ttl grow">Who’s playing?</h1><span className="gap" /></div>
        <div className="fill people">{['Priya', 'Bo'].map((n, p) => <div key={n} className="pal"><Critter p={p} /><b>{n}</b></div>)}<div className="pal add"><Icon of={Plus} /><b>Add a player</b></div></div>
        <p className="mode"><Icon of={Sword} /><span className="grow"><b>Duel</b>, no time limit</span>Change <CaretRight weight="bold" /></p>
        <div className="foot"><Big>Deal</Big></div>
      </div>
    ),
    bare: () => (
      <div className="screen rays">
        <div className="topbar"><More of={CaretLeft} /><span className="grow" /><More /></div>
        <div className="fill halves">{['Priya', 'Bo'].map((n, p) => <div key={n} className={`p${p}`}><Critter p={p} /><b>{n}</b></div>)}</div>
        <p className="link">Add a player <Plus weight="bold" /></p>
        <div className="foot"><Big>Deal</Big></div>
      </div>
    ),
  },
  pass: {
    tidy: () => (
      <div className="screen rays give">
        <div className="topbar"><span className="grow">Priya ruled out 5</span><More of={House} /></div>
        <div className="fill hand"><p>Pass to</p><h1>Bo</h1><Critter p={1} /></div>
        <section className="tally">{[['You', 21, 1], ['Priya', 16, 0]].map(([n, k, p]) => <p key={n} className={`p${p}`}><b>{n}</b><i><u style={{ width: `${(k / 21) * 100}%` }} /></i><span>{k} left</span></p>)}</section>
        <div className="foot panel"><Big>Start my turn</Big></div>
      </div>
    ),
    bare: () => (
      <div className="screen whole p1">
        <div className="topbar"><span className="grow">Priya has 16 left. You have 21.</span><More of={House} /></div>
        <div className="fill hand"><p>Pass to</p><h1>Bo</h1></div>
        <Critter p={1} />
        <div className="foot"><Big>Start my turn</Big></div>
      </div>
    ),
  },
  turn: {
    tidy: () => (
      <div className="screen panel asks">
        <div className="topbar"><Critter p={0} /><h1 className="ttl grow">Ask Bo</h1><b>16 left</b><More /></div>
        <Grid />
        <div className="foot"><div className="pair odd"><Big mint>Guess</Big><Big>End turn</Big></div><p className="link"><Icon of={Fingerprint} /> Bo: hold to peek</p></div>
      </div>
    ),
    bare: () => (
      <div className="screen panel asks edge">
        <Grid />
        <div className="dock"><span className="round"><Critter p={0} /></span><span className="grow"><b>Ask Bo</b>16 left</span><Big mint>Guess</Big><Big>Done</Big></div>
      </div>
    ),
  },
};

const q = new URLSearchParams(location.search);
const Screen = SCREENS[q.get('s') ?? 'home'][q.get('v') ?? 'tidy'];
createRoot(document.getElementById('root')).render(<Screen />);
