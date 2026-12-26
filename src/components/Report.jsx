import { useEffect, useState } from 'react';
import { getReports, reportGift, review } from '../lib/account.js';
import { trackEvent } from '../lib/analytics.js';
import { play } from '../lib/sound.js';
import Sheet from './Sheet.jsx';
import { plural } from './shared.jsx';

/** The same ids as in server/people.js. */
const REASONS = { mean: 'Mean or hateful', adult: 'Sexual or violent', private: 'Someone’s private details', other: 'Something else' };
const trouble = (error) => (error === 'slow' ? 'That’s a lot of reports. Try again in an hour.' : error === 'gone' ? 'This category is already gone.' : error ? 'That didn’t work. Try again.' : '');

/** Reporting a category somebody sent. Nobody needs an account for it. */
export default function Report({ code, onClose, onDone }) {
  const [state, setState] = useState({}); // { busy } | { error } | { sent }
  if (state.sent) {
    return (
      <Sheet key="sent" title="Thanks for telling us" onClose={onDone}>
        <p>We’ll look at it and take it down if it isn’t OK. Whoever made it won’t know it was you.</p>
        <button type="button" className="btn big" onClick={onDone}>Go to the game</button>
      </Sheet>
    );
  }
  return (
    <Sheet key="ask" title="What’s wrong with it?" onClose={onClose}>
      {Object.entries(REASONS).map(([reason, words]) => (
        <button
          key={reason}
          type="button"
          className="btn"
          disabled={state.busy}
          onClick={async () => {
            setState({ busy: true });
            const error = await reportGift(code, reason);
            setState(error ? { error } : { sent: true });
            if (!error) {
              play('select');
              trackEvent('category_reported');
            }
          }}
        >
          {words}
        </button>
      ))}
      <p className="wrong" role="status">{trouble(state.error)}</p>
      <div className="quiet">
        <button type="button" onClick={onClose}>Never mind</button>
      </div>
    </Sheet>
  );
}

/** For the owner: the reported links, one at a time. */
export function Reports({ onClose }) {
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const during = async (work) => {
    setBusy(true);
    const next = await work;
    setAnswer((was) => (next.error && was?.reports ? { ...was, error: next.error } : next));
    setBusy(false);
  };
  useEffect(() => {
    during(getReports());
  }, []);
  const [first, ...rest] = answer?.reports ?? [];
  if (!first) {
    return (
      <Sheet key="none" title="Reports" onClose={onClose}>
        <p role="status">{!answer ? 'Looking…' : answer.error ? 'That didn’t work. Try again.' : 'All clear. Nothing to check.'}</p>
        <button type="button" className="btn big" onClick={onClose}>Close</button>
      </Sheet>
    );
  }
  const { code, own, reasons } = first;
  const words = [...new Set(reasons)].map((r) => REASONS[r] ?? r).join(', ');
  const decide = (down) => {
    play(down ? 'close' : 'select');
    during(review(code, down));
  };
  return (
    <Sheet key={code} title={own.name} onClose={onClose}>
      <p>By {own.from || 'someone'}. Reported by {plural(reasons.length, 'person').replace('persons', 'people')}: {words}.</p>
      <p className="evidence">{own.cards.join(', ')}</p>
      <button type="button" className="btn big" disabled={busy} onClick={() => decide(true)}>Take the link down</button>
      <button type="button" className="btn" disabled={busy} onClick={() => decide(false)}>It’s fine, leave it</button>
      <p className="wrong" role="status">{answer.error ? 'That didn’t work. Try again.' : ''}</p>
      <p className="small">{rest.length ? `${rest.length} more to check.` : 'That’s the last one.'}</p>
      <div className="quiet">
        <button type="button" onClick={onClose}>Later</button>
      </div>
    </Sheet>
  );
}
