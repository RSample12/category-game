import { useEffect, useRef, useState } from 'react';
import { CaretLeft } from '@phosphor-icons/react';
import { iconOf } from '../data/categoryIcons.js';
import { decide, getChecks, reviewLink } from '../lib/community.js';
import { play } from '../lib/sound.js';
import Icon from './Icon.jsx';
import { REASONS } from './Report.jsx';
import { cx, plural } from './shared.jsx';

const people = (n) => (n === 1 ? '1 person' : `${n} people`);
const said = (reasons) => `${people(reasons.length)} said: ${[...new Set(reasons)].map((r) => (REASONS[r] ?? r).toLowerCase()).join(', ')}`;

/** One thing to decide about, with every card: that's what is being decided about. */
function Item({ own, note, why, marked, yes, no, more, busy }) {
  return (
    <li className="check" aria-label={own.name}>
      <div className="head">
        <span className={cx('tile', own.color)}><Icon of={iconOf(own)} /></span>
        <span className="two"><b className={cx(marked === own.name && 'marked')}>{own.name}</b><span>By {own.from || 'someone'}{note}</span></span>
      </div>
      <p className="reason">{why}</p>
      <p className="cards">
        {own.cards.map((c, i) => <span key={c}>{c === marked ? <mark>{c}</mark> : c}{i < own.cards.length - 1 && ', '}</span>)}
      </p>
      <div className="pair">
        <button type="button" className="btn" disabled={busy} onClick={no.act}>{no.name}</button>
        <button type="button" className="btn mint" disabled={busy} onClick={yes.act}>{yes.name}</button>
      </div>
      {more && <button type="button" className="aside" disabled={busy} onClick={more.act}>{more.name}</button>}
    </li>
  );
}

/** For the owner: what the check wasn't sure about, and what people reported, in the community and by link. */
export default function Checks({ onClose }) {
  const [all, setAll] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const top = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const during = async (work) => {
    setBusy(true);
    const next = await work;
    setError(!!next.error);
    if (!next.error) setAll(next);
    setBusy(false);
  };
  useEffect(() => {
    during(getChecks());
    top.current.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const judge = ({ code, v }, what) => () => {
    play(what === 'yes' || what === 'keep' ? 'select' : 'close');
    during(decide('judge', { code, v, what }, all.links));
  };
  const link = (code, down) => () => {
    play(down ? 'close' : 'select');
    during(reviewLink(code, down, all));
  };
  const reported = all ? all.flagged.length + all.links.length : 0;
  return (
    <div className="screen panel inside" role="dialog" aria-modal="true" aria-labelledby="checks" tabIndex={-1} ref={top}>
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onClose}><Icon of={CaretLeft} /></button>
        <h1 id="checks">To check</h1>
      </header>
      <div className="fill list yours">
        <p className="wrong" role="status">{error ? 'That didn’t work. Try again in a moment.' : ''}</p>
        {!all && !error && <p>Looking…</p>}
        {all && (
          <>
            <button type="button" className="switch" role="switch" aria-checked={all.open} disabled={busy} onClick={() => { play('select'); during(decide('sharing', { open: !all.open }, all.links)); }}>
              <span>Community sharing</span><i />
            </button>
            {!all.open && <p>Nobody can share anything new. What’s there stays.</p>}
            {!all.unsure.length && !reported && <p>All clear. Nothing to check.</p>}
            {all.unsure.length > 0 && <h2>Not sure ({all.unsure.length})</h2>}
            <ul className="rows">
              {all.unsure.map((x) => (
                <Item key={x.code} own={x.own} why={x.why?.note || 'Still being checked.'} marked={x.why?.card} busy={busy} no={{ name: 'Not OK', act: judge(x, 'no') }} yes={{ name: 'Approve', act: judge(x, 'yes') }} />
              ))}
            </ul>
            {reported > 0 && <h2>Reported ({reported})</h2>}
            <ul className="rows">
              {all.flagged.map((x) => (
                <Item key={x.code} own={x.own} note={x.hidden ? ', hidden for now' : ', still public'} why={said(x.reasons)} busy={busy} no={{ name: 'Take it down', act: judge(x, 'down') }} yes={{ name: x.hidden ? 'Put it back' : 'It’s fine', act: judge(x, 'keep') }} more={{ name: `Take it down and stop ${x.own.from} from sharing`, act: judge(x, 'stop') }} />
              ))}
              {all.links.map((x) => (
                <Item key={x.code} own={x.own} note=", sent by link" why={said(x.reasons)} busy={busy} no={{ name: 'Take it down', act: link(x.code, true) }} yes={{ name: 'It’s fine', act: link(x.code, false) }} />
              ))}
            </ul>
            {all.stopped.length > 0 && <h2>Can’t share anymore</h2>}
            <ul className="rows">
              {all.stopped.map(({ uid, name }) => (
                <li key={uid} className="row"><b className="grow">{name}</b><button type="button" className="btn" disabled={busy} onClick={() => { play('select'); during(decide('forgive', { uid }, all.links)); }}>Let back in</button></li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
