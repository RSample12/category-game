import { useEffect, useState } from 'react';
import { useAccount } from '../lib/account.js';
import { befriend, meet } from '../lib/friends.js';
import { trackEvent } from '../lib/analytics.js';
import { play } from '../lib/sound.js';
import Account, { trouble } from './Account.jsx';
import Critter from './Critter.jsx';

/** What a friend's invite link opens. Being friends needs an account, so this is where signing in comes up. */
export default function Invite({ code, onDone }) {
  const me = useAccount();
  const [by, setBy] = useState(null); // { name, monster } | { error }
  const [asking, setAsking] = useState(false); // the sign-in sheet is open
  const [state, setState] = useState(null); // 'busy' | 'friends' | { error }
  const load = async () => {
    setBy(null);
    const answer = await meet(code);
    setBy(answer.by ?? { error: answer.error });
  };
  useEffect(() => {
    load();
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  const join = async () => {
    setState('busy');
    const error = await befriend(code);
    if (error) return setState({ error });
    play('open');
    trackEvent('friend_added');
    return setState('friends');
  };
  // Signing in was the first half of "Be friends": carry on with it, unless they changed their mind.
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    if (asking || !wanted) return;
    setWanted(false);
    if (me?.name) join();
  }, [asking, wanted]); // eslint-disable-line react-hooks/exhaustive-deps

  const error = by?.error ?? state?.error;
  const dead = error === 'over' || error === 'self';
  const title = !by
    ? 'Opening…'
    : error === 'self'
      ? 'This is your own invite'
      : error === 'over'
        ? 'This invite doesn’t work anymore'
        : by.error
          ? 'That didn’t work'
          : state === 'friends'
            ? `You and ${by.name} are friends`
            : `${by.name} wants to be friends`;
  const say = !by ? '' : error === 'self' ? 'Send it to somebody, and you’ll be friends when they open it.' : error === 'over' ? 'Ask your friend for a new one.' : by.error ? trouble(by.error) : state === 'friends' ? 'Tap your monster on Home to find your friends.' : 'Send each other the categories you make.';
  const mine = me?.name ? me.monster : ((by?.monster ?? 0) + 1) % 4;
  return (
    <>
      <div className="screen rays gift" ref={(el) => { if (el) el.inert = asking; }}>
        <div className="fill middle">
          <h1>{title}</h1>
          {by && (
            <div className="duo" aria-hidden="true">
              {!by.error && !dead && <Critter p={by.monster} />}
              <Critter p={mine} />
            </div>
          )}
          <p className="say">{say}</p>
          {state?.error && !dead && <p className="say trouble" role="status">{state.error === 'full' ? 'One of you has as many friends as the game can hold.' : trouble(state.error)}</p>}
        </div>
        <div className="foot dark">
          {by?.error && !dead && <button type="button" className="btn big" onClick={load}>Try again</button>}
          {by && !by.error && !dead && state !== 'friends' && (
            <button
              type="button"
              className="btn big"
              disabled={state === 'busy'}
              onClick={() => {
                if (me?.name) return join();
                play('open');
                setWanted(true);
                return setAsking(true);
              }}
            >
              {state === 'busy' ? 'One moment…' : 'Be friends'}
            </button>
          )}
          {dead || state === 'friends' ? (
            <button type="button" className="btn big" onClick={() => onDone(state === 'friends')}>{state === 'friends' ? 'See your friends' : 'Go to the game'}</button>
          ) : (
            by && <div className="quiet"><button type="button" onClick={() => { play('close'); onDone(false); }}>No thanks</button></div>
          )}
        </div>
      </div>
      {asking && <Account why="friend" onClose={() => { play('close'); setAsking(false); }} />}
    </>
  );
}
