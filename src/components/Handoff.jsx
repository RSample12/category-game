import { getCategory, getItem } from '../data/categories.js';
import { duelOf, remainingIds, hunterOf } from '../game/engine.js';
import { cx, minutes, nameOf, playersOf, plural, useSettled } from './shared.jsx';
import Critter from './Critter.jsx';
import FitName from './FitName.jsx';

/** What happened on the turn that just ended. */
function reportText(s, r) {
  const nm = (p) => nameOf(s, p);
  const item = r.itemId && getItem(s.categoryId, r.itemId).name;
  if (r.kind === 'cracked') {
    return `${nm(r.p)} guessed ${nm(r.out)}’s secret, ${item}. ${nm(r.out)} is out. ${nm(r.p)} now questions ${nm(r.next)}, ${r.took ? `using ${nm(r.out)}’s board` : 'starting fresh'}.`;
  }
  if (r.kind === 'out') {
    const h = hunterOf(s, r.p);
    let then = '';
    if (r.takeover >= 0) then = ` ${nm(r.takeover)} now questions ${nm(r.next)}, starting fresh.`;
    else if (h >= 0) then = ` ${nm(r.p)} still answers ${nm(h)}’s questions.`;
    return `${nm(r.p)} guessed ${item}. Wrong, and that was their last card, so ${nm(r.p)} is out.${then}`;
  }
  if (r.kind === 'honest') return `${nm(r.by)} told the truth, so ${nm(r.p)}’s turn is over.`;
  if (r.kind === 'accused') return `${nm(r.p)} guessed ${item}. Wrong.`;
  if (r.count > 0) return `${r.timeUp ? 'Time’s up! ' : ''}${nm(r.p)} ruled out ${plural(r.count, 'card')}.`;
  return r.timeUp ? `Time’s up! ${nm(r.p)} ruled nothing out.` : `${nm(r.p)} asked a question and ruled nothing out.`;
}

/** Between turns: the phone changes hands here, with nothing secret on screen. */
export default function Handoff({ s, send, tools }) {
  const p = s.current;
  const r = s.report;
  const missed = r && ['accused', 'out', 'honest'].includes(r.kind);
  const total = getCategory(s.categoryId).items.length;
  const order = [p, ...playersOf(s).filter((q) => q !== p && s.alive[q])];
  const ready = useSettled(s.turn);
  const name = nameOf(s, p);
  const again = r?.missed !== undefined; // the other player was caught lying and misses this turn
  const kind = duelOf(s);
  const usedBy = (q) => (q === p ? s.spent : s.used[q]);
  return (
    <div className="screen rays pass">
      <div className="topbar">
        <span className="grow">{kind === 'bo3' ? `Round ${s.rounds[0] + s.rounds[1] + 1}, turn ${s.turn}` : `Turn ${s.turn}`}</span>
        {tools}
      </div>
      <header>
        <h1>
          <span>{again ? 'Go again' : 'Pass to'}</span> <FitName className="name" text={name} maxLines={1} min={18} oneLineFloor={0.4} />
        </h1>
        <Critter p={p} />
      </header>
      <div className="fill sheet">
        {r && (
          <p className={cx('report', missed && 'missed')}>
            {missed && <Critter p={r.p} />}
            <span>
              {reportText(s, r)}
              {again && ` ${nameOf(s, r.missed)} was caught lying and misses a turn.`}
            </span>
          </p>
        )}
        {/* Everyone's cards left, you first. The shortest bar is closest to a guess. */}
        <ul className="race" aria-label="Cards left">
          {order.map((q) => {
            const left = remainingIds(s, q).length;
            return (
              <li key={q} className={`p${q}`}>
                <Critter p={q} />
                <span className="who">
                  <FitName text={q === p ? 'You' : nameOf(s, q)} maxLines={1} min={11} oneLineFloor={0.5} />
                </span>
                <span className="track" aria-hidden="true">
                  <i style={{ width: `${(left / total) * 100}%` }} />
                </span>
                <span className="n">{left} left</span>
                {kind === 'speed' && (
                  <b className="time">
                    <span className="sr-only">Time left: </span>
                    {minutes(s.clock * 1000 - usedBy(q))}
                  </b>
                )}
              </li>
            );
          })}
        </ul>
        {/* Takes whatever height is left. Down to one line on short screens. */}
        <div className="faceoff">
          <div>
            <p>
              You’re questioning <FitName className="name" text={nameOf(s, s.targets[p])} maxLines={1} min={16} oneLineFloor={0.5} />
            </p>
            <Critter p={p} />
            <span className="bubble" aria-hidden="true">?</span>
            <Critter p={s.targets[p]} />
          </div>
        </div>
      </div>
      <div className="foot">
        <button type="button" className="btn big" disabled={!ready} onClick={() => send({ type: 'START_TURN' })}>
          <FitName className="fit" text={`I’m ${name}, start my turn`} maxLines={1} min={13} oneLineFloor={0.6} />
        </button>
      </div>
    </div>
  );
}
