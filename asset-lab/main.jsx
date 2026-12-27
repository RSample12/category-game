import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, useAnimate } from 'motion/react';
import { Howl } from 'howler';
import lottie from 'lottie-web/build/player/lottie_light';
import { Avatar, Style } from '@dicebear/core/lite';
import {
  Smiley, Lightning, Sword, GameController, Dog, PawPrint, Fish, Bird, Orange, Carrot, IceCream, Hamburger,
  FilmSlate, MicrophoneStage, SoccerBall, Crown, GlobeHemisphereWest, Bank, MapTrifold, Buildings,
  MagnifyingGlass, Lock, Cards, Trophy, Question,
} from '@phosphor-icons/react';
import { CATEGORIES } from '../src/data/categories.js';
import { ANIMALS, CHARACTERS, CURRENT_FONT, FONTS, ICON_SETS, SOUNDS, TEXTURES } from './catalog.js';
import icons from './icons.generated.json';
import { burst, ring } from './lottie.js';
import './fonts.js';
import './lab.css';

const TABS = ['Fonts', 'Icons', 'Characters', 'Motion', 'Sound', 'Textures'];
const PHOSPHOR = {
  cartoons: Smiley, pokemon: Lightning, anime: Sword, games: GameController, dogs: Dog, wild: PawPrint, sea: Fish, birds: Bird,
  fruits: Orange, veggies: Carrot, desserts: IceCream, restaurants: Hamburger, actors: FilmSlate, musicians: MicrophoneStage,
  soccer: SoccerBall, history: Crown, countries: GlobeHemisphereWest, landmarks: Bank, states: MapTrifold, cities: Buildings,
  guess: MagnifyingGlass, secret: Lock, deal: Cards, win: Trophy,
};
const PLAYERS = ['Ann', 'Bo', 'Cy', 'Dee', 'Priya', 'Mateo', 'Yuki', 'Sam'];
const PICKS_KEY = 'guesswork:asset-lab-picks';

/* ---------- picks ---------- */

function usePicks() {
  const [picks, setPicks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PICKS_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(PICKS_KEY, JSON.stringify(picks));
    } catch {
      /* private mode: picks last until the page closes */
    }
  }, [picks]);
  const toggle = (label) => setPicks((p) => (p.includes(label) ? p.filter((x) => x !== label) : [...p, label]));
  return { picks, toggle, clear: () => setPicks([]) };
}

function Pick({ picks, group, name }) {
  const label = `${group}: ${name}`;
  const on = picks.picks.includes(label);
  return (
    <button type="button" className="pick" aria-pressed={on} aria-label={`Pick ${name}`} onClick={() => picks.toggle(label)}>
      {on ? 'Picked' : 'Pick'}
    </button>
  );
}

function Item({ picks, group, name, note, license, warn, children }) {
  return (
    <article className="item">
      <header className="item-head">
        <div>
          <h3>{name}</h3>
          {note && <p>{note}</p>}
        </div>
        <Pick picks={picks} group={group} name={name} />
      </header>
      {children}
      {warn && <p className="warn">{warn}</p>}
      <p className="license">{license}</p>
    </article>
  );
}

/* ---------- sections ---------- */

/** The hardest real text in the game: the title, a handoff, long names, accents and a rule. */
function FontSpecimen({ f }) {
  return (
    <div className="stage specimen">
      <p className="sp-title" style={{ ...f.display, fontSize: f.titleSize }}>Guesswork</p>
      <p className="sp-hand" style={f.display}>Pass to Priya</p>
      <div className="sp-cards">
        {['SpongeBob SquarePants', 'Zlatan Ibrahimović', 'Crème Brûlée', 'Luka Modrić'].map((t) => (
          <span key={t} style={{ ...f.display, fontSize: f.cardSize, fontStretch: f.cardStretch ?? f.display.fontStretch }}>{t}</span>
        ))}
      </div>
      <p className="sp-body" style={f.text}>
        Ask Ann a yes/no question. <b>Rule out</b> cards or guess one, never both. 12 of 20 left, turn 3.
      </p>
    </div>
  );
}

function FontsTab({ picks }) {
  return (
    <>
      <p className="intro">Nine pairs at the sizes a phone would show. Each has a headline font and a reading font.</p>
      {FONTS.map((f) => (
        <Item key={f.id} picks={picks} group="Font" name={`${f.name} + ${f.body}`} note={f.note} license={f.license} warn={f.warn}>
          <FontSpecimen f={f} />
        </Item>
      ))}
      <article className="item">
        <header className="item-head"><div><h3>What you have now</h3><p>{CURRENT_FONT.name} + {CURRENT_FONT.body}, to compare.</p></div></header>
        <FontSpecimen f={CURRENT_FONT} />
      </article>
    </>
  );
}

function Glyph({ set, id }) {
  if (set === 'phosphor') {
    const I = PHOSPHOR[id] ?? Question; // a new category with no lab icon yet
    return <I size={36} weight="duotone" aria-hidden="true" />;
  }
  const i = icons[set][id];
  if (!i) return <Question size={36} weight="duotone" aria-hidden="true" />;
  // Icon bodies come from the pinned Iconify packages, never from user input.
  return <svg width="36" height="36" viewBox={`0 0 ${i.size} ${i.size}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: i.body }} />;
}

function IconsTab({ picks }) {
  const extra = [['guess', 'Guess'], ['secret', 'Secret'], ['deal', 'Deal'], ['win', 'Win']];
  return (
    <>
      <p className="intro">The first 20 categories in each set, plus four game actions.</p>
      {ICON_SETS.map((set) => (
        <Item key={set.id} picks={picks} group="Icons" name={set.name} note={set.note} license={set.license}>
          <ul className="stage icons">
            {[...CATEGORIES.filter((c) => PHOSPHOR[c.id]).map((c) => [c.id, c.name]), ...extra].map(([id, name]) => (
              <li key={id}><Glyph set={set.id} id={id} /><span>{name}</span></li>
            ))}
          </ul>
        </Item>
      ))}
    </>
  );
}

function CharactersTab({ picks }) {
  const sets = useMemo(
    () => CHARACTERS.map((c) => {
      const style = new Style(c.style);
      return { ...c, faces: PLAYERS.map((seed) => ({ seed, src: new Avatar(style, { seed, size: 144 }).toDataUri() })) };
    }),
    [],
  );
  return (
    <>
      <p className="intro">A player’s name always makes the same character, so they need no accounts or uploads.</p>
      {sets.map((c) => (
        <Item key={c.id} picks={picks} group="Characters" name={c.name} note={c.note} license={c.license}>
          <ul className="stage faces">
            {c.faces.map((f) => <li key={f.seed}><img src={f.src} width="72" height="72" alt="" /><span>{f.seed}</span></li>)}
          </ul>
        </Item>
      ))}
      <Item picks={picks} group="Characters" name="Kenney animals" note="Fixed set of 30 heads. Players choose one." license="CC0, no credit needed, by Kenney">
        <ul className="stage faces animals">
          {ANIMALS.map((a) => <li key={a.id}><img src={a.url} alt="" loading="lazy" /><span>{a.id}</span></li>)}
        </ul>
      </Item>
    </>
  );
}

function Demo({ picks, name, note, play, tech = 'Motion, MIT', children }) {
  return (
    <Item picks={picks} group="Motion" name={name} note={note} license={tech}>
      <div className="stage demo">{children}</div>
      <button type="button" className="play" onClick={play}>Play {name.toLowerCase()}</button>
    </Item>
  );
}

function LottieDemo({ picks, name, note, data }) {
  const box = useRef(null);
  const anim = useRef(null);
  useEffect(() => {
    // The player writes to its data, so give it a copy.
    anim.current = lottie.loadAnimation({ container: box.current, renderer: 'svg', loop: false, autoplay: false, animationData: structuredClone(data) });
    anim.current.goToAndStop(18, true);
    return () => anim.current.destroy();
  }, [data]);
  return (
    <Demo picks={picks} name={name} note={note} tech="Ours, played with Lottie (MIT)" play={() => anim.current.goToAndPlay(0, true)}>
      <div className="lottie" ref={box} />
    </Demo>
  );
}

function MotionTab({ picks }) {
  const [flipped, setFlipped] = useState(false);
  const [round, setRound] = useState(0);
  const [stampRef, stamp] = useAnimate();
  const [shakeRef, shake] = useAnimate();
  return (
    <MotionConfig reducedMotion="user">
      <p className="intro">Tap to play. If your phone has Reduce Motion on, movement is cut back here too.</p>
      <Demo picks={picks} name="Card flip" note="For showing your secret." play={() => setFlipped((v) => !v)}>
        <motion.div className="card3d" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: 'spring', stiffness: 220, damping: 20 }}>
          <span className="face back">?</span>
          <span className="face front">Poodle</span>
        </motion.div>
      </Demo>
      <Demo picks={picks} name="Stamp" note="For ruling a card out." play={() => stamp(stampRef.current, { scale: [2.4, 0.92, 1], opacity: [0, 1, 1] }, { duration: 0.32, ease: 'easeOut' })}>
        <div className="card">Beagle<span className="stamp" ref={stampRef}>Nope</span></div>
      </Demo>
      <Demo picks={picks} name="Deal" note="For starting a round." play={() => setRound((r) => r + 1)}>
        {['Pug', 'Corgi', 'Boxer', 'Husky'].map((t, i) => (
          <motion.div key={`${t}${round}`} className="card small" initial={round ? { y: 160, rotate: 30, opacity: 0 } : false} animate={{ y: 0, rotate: (i - 1.5) * 5, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: i * 0.09 }}>{t}</motion.div>
        ))}
      </Demo>
      <Demo picks={picks} name="Wrong guess" note="A quick head-shake." play={() => shake(shakeRef.current, { x: [0, -14, 12, -8, 5, 0] }, { duration: 0.42 })}>
        <div className="card" ref={shakeRef}>Dalmatian</div>
      </Demo>
      <LottieDemo picks={picks} name="Confetti" note="For a win." data={burst} />
      <LottieDemo picks={picks} name="Timer ring" note="For the turn clock." data={ring} />
    </MotionConfig>
  );
}

function SoundTab({ picks }) {
  const cache = useRef({});
  useEffect(() => () => Object.values(cache.current).forEach((h) => h.unload()), []);
  const play = (o) => {
    cache.current[o.id] ??= new Howl({ src: [o.url], volume: 0.8 });
    cache.current[o.id].play();
  };
  return (
    <>
      <p className="intro">Turn your ringer on first. All of these are by Kenney: CC0, no credit needed.</p>
      {SOUNDS.map((g) => (
        <article className="item" key={g.when}>
          <h3>{g.when}</h3>
          <ul className="sounds">
            {g.options.map((o) => (
              <li key={o.id}>
                <button type="button" className="play" onClick={() => play(o)}>Play {o.name.toLowerCase()}</button>
                <Pick picks={picks} group="Sound" name={`${o.name} (${g.when.toLowerCase()})`} />
              </li>
            ))}
          </ul>
        </article>
      ))}
    </>
  );
}

function TexturesTab({ picks }) {
  return (
    <>
      <p className="intro">Shown behind a card. Use the switch at the top of the page to see them light or dark.</p>
      {TEXTURES.map((t) => (
        <Item key={t.id} picks={picks} group="Texture" name={t.name} license={t.license}>
          <div className="stage texture">
            <i className={`tex tex-${t.url ? 'image' : t.id}`} style={t.url && { maskImage: `url(${t.url})`, WebkitMaskImage: `url(${t.url})` }} />
            <div className="card">Penguin</div>
          </div>
        </Item>
      ))}
    </>
  );
}

const PANELS = { Fonts: FontsTab, Icons: IconsTab, Characters: CharactersTab, Motion: MotionTab, Sound: SoundTab, Textures: TexturesTab };

function Lab() {
  const fromHash = () => TABS.find((t) => t.toLowerCase() === window.location.hash.slice(1)) ?? 'Fonts';
  const [tab, setTab] = useState(fromHash);
  const [dark, setDark] = useState(false);
  const [copied, setCopied] = useState('');
  const picks = usePicks();
  const Panel = PANELS[tab];
  useEffect(() => {
    const onHash = () => setTab(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`My Guesswork asset picks:\n${picks.picks.map((p) => `- ${p}`).join('\n')}`);
      setCopied('Copied. Paste it to Claude.');
    } catch {
      setCopied('Copy was blocked. Take a screenshot instead.');
    }
    setTimeout(() => setCopied(''), 3000);
  };
  return (
    <div className={`lab ${dark ? 'on-dark' : 'on-light'}`}>
      <header className="top">
        <h1>Asset lab</h1>
        <p>Fonts, art and sound that are cleared for a paid game. Pick what you like, then send Claude the list.</p>
        <button type="button" className="switch" aria-pressed={dark} onClick={() => setDark((d) => !d)}>Dark backdrop</button>
      </header>
      <div className="bar">
        <nav aria-label="Asset types">
          {TABS.map((t) => (
            <a key={t} href={`#${t.toLowerCase()}`} aria-current={t === tab ? 'page' : undefined} onClick={() => window.scrollTo(0, 0)}>{t}</a>
          ))}
        </nav>
      </div>
      <main aria-label={tab}><Panel picks={picks} /></main>
      <footer className="tray">
        <p role="status">{copied || (picks.picks.length ? `${picks.picks.length} picked` : 'Nothing picked yet')}</p>
        <button type="button" className="quiet" disabled={!picks.picks.length} onClick={picks.clear}>Clear</button>
        <button type="button" className="copy" disabled={!picks.picks.length} onClick={copy}>Copy list</button>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('lab')).render(<StrictMode><Lab /></StrictMode>);
