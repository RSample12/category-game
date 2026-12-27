import { useEffect, useState } from 'react';
import { ShareNetwork, SignOut, Trash } from '@phosphor-icons/react';
import { getCategory } from '../data/categories.js';
import { MAX_PERSON, tidy } from '../data/own.js';
import { deleteAccount, linkTo, prepare, setName, signIn, signOut, useAccount } from '../lib/account.js';
import { savedName } from '../online/api.js';
import { COMMUNITY, SOCIAL } from '../lib/features.js';
import { shareLink } from '../lib/share.js';
import { trackEvent } from '../lib/analytics.js';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import Checks from './Checks.jsx';
import { GoPublic, Share } from './Share.jsx';
import Sheet from './Sheet.jsx';
import { SendList } from './Friends.jsx';
import { getMade } from '../lib/yours.js';
import { useCircle } from '../lib/friends.js';
import { EMAIL } from '../lib/contact.js';

const TROUBLE = {
  offline: 'No connection. Try again in a moment.',
  blocked: 'Your browser stopped the Google window. Open the game in Safari or Chrome and try again.',
  failed: 'Google couldn’t sign you in here. Open the game in Safari or Chrome and try again.',
  over: 'You’re not friends anymore.',
  slow: 'That was a lot at once. Wait a few minutes and try again.',
  down: `This category was reported, so its link is off. If that’s a mistake, write to ${EMAIL}.`,
  gone: 'You’ve been signed out. Sign in and try again.',
  who: 'You’ve been signed out. Sign in and try again.',
};
export const trouble = (error) => (error && error !== 'closed' ? (TROUBLE[error] ?? 'That didn’t work. Try again.') : '');
const MONSTERS = ['Orange', 'Mint', 'Purple', 'Pink'];

/** Google's own mark, as its rules for sign-in buttons ask. */
const GoogleMark = () => (
  <svg className="icon" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** Google's part, once it has loaded: its window only opens straight from a tap. */
function useGoogle(setError) {
  const [google, setGoogle] = useState(null);
  useEffect(() => {
    prepare().then(setGoogle, () => setError('offline'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return google;
}

function SignIn({ why, onClose }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const google = useGoogle(setError);
  return (
    <Sheet title={why === 'send' ? 'Send it to a friend' : why === 'public' ? 'Share it with everyone' : why === 'friend' ? 'Sign in to be friends' : 'Keep them safe'} onClose={onClose}>
      <p>{why === 'public' ? 'Sign in first, so it stays yours to change or take down. Others only see the player name you pick.' : why === 'send' ? 'Sign in and your category gets a link. Your friend can open it without signing in.' : why === 'friend' ? 'So the game knows who to send things to. It’s one tap.' : `Your categories will be waiting on any phone you sign in on.${SOCIAL ? ' You can send them to friends, too.' : ''}`}</p>
      <button
        type="button"
        className="btn big google"
        disabled={busy || (!google && !error)}
        onClick={async () => {
          if (!google) {
            setError(null);
            return onClose();
          }
          setBusy(true);
          setError(null);
          const problem = await signIn(google);
          setBusy(false);
          setError(problem);
          if (!problem) {
            play('open');
            trackEvent('signed_in');
          }
          return undefined;
        }}
      >
        {google || !error ? <><GoogleMark /> {busy ? 'One moment…' : 'Continue with Google'}</> : 'Close'}
      </button>
      <p className="wrong" role="status">{trouble(error)}</p>
      <p className="small">You never need this to play. <a href="/privacy" target="_blank">What we keep</a></p>
      <div className="quiet">
        <button type="button" onClick={onClose}>Not now</button>
      </div>
    </Sheet>
  );
}

function Name({ me, onClose, onSaved, onDelete, onReports }) {
  const isNew = !me.name;
  const [name, setText] = useState(me.name || savedName().slice(0, MAX_PERSON));
  const [monster, setMonster] = useState(isNew ? 1 : me.monster);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const during = async (work, then) => {
    setBusy(true);
    const problem = await work();
    setBusy(false);
    setError(problem);
    if (!problem) then();
  };
  return (
    <Sheet title={isNew ? 'What should friends see?' : 'Your account'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (tidy(name) && !busy) during(() => setName(tidy(name), monster), onSaved);
        }}
      >
        <input className="write" type="text" aria-label="Your name" placeholder="Your name" maxLength={MAX_PERSON} autoComplete="off" autoCapitalize="words" enterKeyHint="done" value={name} onChange={(e) => setText(e.target.value)} />
        <div className="monsters" role="radiogroup" aria-label="Your monster">
          {MONSTERS.map((label, p) => (
            <button key={label} type="button" role="radio" aria-label={label} aria-checked={p === monster} onClick={() => { play('select'); setMonster(p); }}>
              <Critter p={p} />
            </button>
          ))}
        </div>
        <p>Friends see this name and monster. Never your email.</p>
        <button type="submit" className="btn big" disabled={!tidy(name) || busy}>{busy ? 'One moment…' : isNew ? 'Done' : 'Save'}</button>
        <p className="wrong" role="status">{trouble(error)}</p>
      </form>
      {!isNew && (
        <>
          {me.reports !== undefined && <button type="button" className={me.reports ? 'btn mint' : 'btn'} onClick={onReports}>{me.reports ? `To check: ${me.reports}` : 'To check: nothing'}</button>}
          <p className="small">Signing out takes your categories off this phone. They stay in your account.</p>
          <div className="quiet">
            <button type="button" disabled={busy} onClick={() => during(signOut, () => { play('close'); onClose(); })}>
              <Icon of={SignOut} /> Sign out
            </button>
            <button type="button" disabled={busy} onClick={onDelete}>
              <Icon of={Trash} /> Delete account
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Without friends or a community nobody sees a name, so there's none to pick. */
function Mine({ onClose, onDelete }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  return (
    <Sheet title="Your account" onClose={onClose}>
      <p>Your categories are kept in your account, on any phone you sign in on.</p>
      <p className="small">Signing out takes them off this phone. They stay in your account.</p>
      <button
        type="button"
        className="btn big"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const problem = await signOut();
          setBusy(false);
          setError(problem);
          if (!problem) onClose();
        }}
      >
        <Icon of={SignOut} /> {busy ? 'One moment…' : 'Sign out'}
      </button>
      <p className="wrong" role="status">{trouble(error)}</p>
      <div className="quiet">
        <button type="button" disabled={busy} onClick={onDelete}>
          <Icon of={Trash} /> Delete account
        </button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

function Delete({ onClose, onDone }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const google = useGoogle(setError);
  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <p>{SOCIAL ? 'Your name, your friends, what you shared with everyone, your account’s copy of your categories and every link you sent are' : 'Your account and its copy of your categories are'} deleted for good. This phone keeps its own copy.</p>
      <p>Google will ask you to sign in once more, to make sure it’s you.</p>
      <button type="button" className="btn big" onClick={onClose}>Keep my account</button>
      <button
        type="button"
        className="btn"
        disabled={!google || busy}
        onClick={async () => {
          setBusy(true);
          const problem = await deleteAccount(google);
          setBusy(false);
          setError(problem);
          if (!problem) onDone();
        }}
      >
        <Icon of={Trash} /> {busy ? 'One moment…' : 'Delete my account'}
      </button>
      <p className="wrong" role="status">{trouble(error)}</p>
    </Sheet>
  );
}

function Send({ id, onClose }) {
  const { name } = getCategory(id);
  const [link, setLink] = useState({});
  const [note, setNote] = useState('');
  const get = () => {
    setLink({});
    linkTo(id).then(setLink);
  };
  useEffect(get, [id]);
  const friends = useCircle().friends.length > 0;
  const [problem, setProblem] = useState(null);
  return (
    <Sheet title={`Send ${name}`} onClose={onClose}>
      {friends && link.error !== 'down' ? <SendList id={id} onTrouble={setProblem} /> : <p>Your friend can look inside and keep a copy. Anyone with the link can open it.</p>}
      <p className="wrong" role="status">{trouble(problem)}</p>
      <button
        type="button"
        className={friends ? 'btn' : 'btn big mint'}
        disabled={!link.url && (!link.error || link.error === 'down')}
        onClick={async () => {
          if (link.error) return get();
          play('tap');
          const how = await shareLink({ title: 'Guesswork', text: `Play “${name}” on Guesswork!`, url: link.url });
          setNote(how === 'copied' ? 'Link copied. Paste it to a friend.' : how === 'failed' ? link.url : '');
          if (how === 'shared' || how === 'copied') trackEvent('category_sent');
          return undefined;
        }}
      >
        {link.error === 'down' ? 'Link is off' : link.error ? 'Try again' : link.url ? <><Icon of={ShareNetwork} /> {friends ? 'Send a link instead' : 'Send the link'}</> : 'One moment…'}
      </button>
      <p className={link.error ? 'wrong' : ''} role="status">{trouble(link.error) || note}</p>
      <p className="small">Change your cards later and the link shows the new ones. Delete the category and it stops working.</p>
      <div className="quiet">
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

/**
 * Everything about the account, one step at a time. `start`: 'keep', 'me', 'friend' (from an invite), or with a
 * category's id: 'share' (with who?), 'send' (to a friend) or 'public' (with everyone).
 */
export default function Account({ why: start, id, onClose, onChange, onSee }) {
  const [why, setWhy] = useState(start);
  const me = useAccount();
  const [deleting, setDeleting] = useState(false);
  const [checking, setChecking] = useState(false);
  if (SOCIAL && checking && me) return <Checks onClose={() => setChecking(false)} />;
  if (deleting) return <Delete key="delete" onClose={() => setDeleting(false)} onDone={onClose} />;
  if (!COMMUNITY && why === 'share') setWhy('send'); // the only way to share it
  if (COMMUNITY && why === 'share' && getMade(id)) return <Share key="share" id={id} onSend={() => { play('open'); setWhy('send'); }} onPublic={() => { play('open'); setWhy('public'); }} onClose={onClose} />;
  if (!me) return <SignIn key="in" why={why} onClose={onClose} />;
  if (!SOCIAL) return why === 'me' ? <Mine key="mine" onClose={onClose} onDelete={() => setDeleting(true)} /> : <Closed onClose={onClose} />;
  if (!me.name || why === 'me') return <Name key="name" me={me} onClose={onClose} onSaved={() => { play('select'); if (why !== 'send' && why !== 'public') onClose(); }} onDelete={() => setDeleting(true)} onReports={() => { play('open'); setChecking(true); }} />;
  if (why === 'send' && getCategory(id)) return <Send key="send" id={id} onClose={onClose} />;
  if (COMMUNITY && why === 'public' && getMade(id)) return <GoPublic key="public" id={id} onChange={onChange} onSee={onSee} onClose={onClose} />;
  return <Closed onClose={onClose} />;
}
/** Nothing left to do. */
function Closed({ onClose }) {
  useEffect(onClose, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
