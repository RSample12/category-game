import { useState } from 'react';
import { reportGift } from '../lib/account.js';
import { trackEvent } from '../lib/analytics.js';
import { play } from '../lib/sound.js';
import Sheet from './Sheet.jsx';

/** The same ids as in server/people.js. */
export const REASONS = { mean: 'Mean or hateful', adult: 'Sexual or violent', private: 'Someone’s private details', other: 'Something else' };
const trouble = (error) => (error === 'slow' ? 'That’s a lot of reports. Try again in an hour.' : error === 'gone' ? 'This category is already gone.' : error ? 'That didn’t work. Try again.' : '');

/** Reporting a category, one somebody sent or (with another `send`) one from the community. Nobody needs an account for it. */
export default function Report({ code, send = reportGift, done = 'Go to the game', onClose, onDone }) {
  const [state, setState] = useState({}); // { busy } | { error } | { sent }
  if (state.sent) {
    return (
      <Sheet key="sent" title="Thanks for telling us" onClose={onDone}>
        <p>We’ll look at it and take it down if it isn’t OK. Whoever made it won’t know it was you.</p>
        <button type="button" className="btn big" onClick={onDone}>{done}</button>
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
            const error = await send(code, reason);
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
