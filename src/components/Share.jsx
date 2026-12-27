import { useState } from 'react';
import { Check, PaperPlaneTilt, UsersThree } from '@phosphor-icons/react';
import { iconOf } from '../data/categoryIcons.js';
import { useAccount } from '../lib/account.js';
import { trackEvent } from '../lib/analytics.js';
import { FRIENDS } from '../lib/features.js';
import { isChanged, shareWithAll, unshare, useCommunity } from '../lib/community.js';
import { EMAIL } from '../lib/contact.js';
import { play } from '../lib/sound.js';
import { getMade } from '../lib/yours.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import { cx, plural } from './shared.jsx';

/** Why it can't go public (WHY in server/check.js). */
const WHY = {
  mean: 'It looks mean or hateful.',
  adult: 'It’s rude, or not for all ages.',
  private: 'It looks like a real person you know.',
  contact: 'Phone numbers, addresses, accounts and links can’t go public.',
  other: 'It doesn’t fit a game for everyone.',
};
const TROUBLE = {
  offline: 'No connection. Try again in a moment.',
  slow: 'That was a lot at once. Try again in a few hours.',
  full: 'Three of yours are waiting for a check. Share more when they’re done.',
  closed: 'Sharing with everyone is off right now. Try again another day.',
  down: `This one was reported, so it can’t be public. If that’s a mistake, write to ${EMAIL}.`,
  stopped: `You can’t share with everyone anymore, because of reports. If that’s a mistake, write to ${EMAIL}.`,
};
const trouble = (error) => (error ? (TROUBLE[error] ?? 'That didn’t work. Try again.') : '');
const Who = ({ p }) => <div className="perch"><Critter p={p} /></div>;

/** The first question: who is it for? When it's already public: how it's doing. */
export function Share({ id, onSend, onPublic, onClose }) {
  const own = getMade(id);
  const me = useAccount();
  const share = useCommunity().shares?.[id];
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const gone = share?.state === 'down' || share?.state === 'hidden';
  const live = share?.state === 'live';
  const changed = live && isChanged(share, own, me?.name);
  const fix = share && !gone && (share.next ?? share.state) === 'no' && !isChanged(share, own, me?.name);
  const waiting = share && !gone && (share.next ?? share.state) === 'checking';
  const said = gone
    ? trouble('down')
    : waiting && live ? 'Everyone still sees the version from before. A person is checking your changes.'
      : waiting ? 'A person is checking it. Until then, only people you send it to can see it.'
        : fix && live ? 'Everyone still sees the version from before. Your changes can’t go public yet.'
          : changed ? 'Everyone still sees the version from before your changes.'
            : live ? `It’s public. ${share.saves ? `Saved by ${share.saves === 1 ? '1 person' : `${share.saves} people`}.` : 'Nobody has saved it yet.'}`
              : 'Only people you send it to can see it now.';
  return (
    <Sheet title={`Share ${own.name}`} onClose={onClose}>
      {FRIENDS && <button type="button" className="btn tall" onClick={onSend}><Icon of={PaperPlaneTilt} /> Send to a friend</button>}
      {!gone && !waiting && (!live || changed) && (
        <button type="button" className="btn tall mint" onClick={onPublic}><Icon of={UsersThree} /> {fix ? 'See what to fix' : live ? 'Share your changes' : 'Share with everyone'}</button>
      )}
      {fix && live && <button type="button" className="btn tall mint" onClick={onPublic}>See what to fix</button>}
      <p className="small">{said}</p>
      <p className="wrong" role="status">{trouble(error)}</p>
      <div className="quiet">
        {(live || waiting) && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              play('close');
              setBusy(true);
              setError(await unshare(id));
              setBusy(false);
            }}
          >
            {live ? 'Take it down' : 'Don’t share it'}
          </button>
        )}
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

/** Sharing with everyone: what they'll see, the rules, and what the check said. */
export function GoPublic({ id, onChange, onSee, onClose }) {
  const own = getMade(id);
  const me = useAccount();
  const share = useCommunity().shares?.[id];
  const now = share && !isChanged(share, own, me.name) ? (share.next ?? share.state) : null; // what the check says about these very cards
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (now === 'no' && !busy) {
    const { why, card } = share.why;
    const what = !card ? null : card === own.name ? 'name' : card === me.name ? 'you' : 'card';
    return (
      <Sheet key="no" above={<Who p={2} />} title={what === 'card' ? 'One card can’t go public' : what === 'name' ? 'The name can’t go public' : what === 'you' ? 'Your player name can’t go public' : 'This one can’t go public'} onClose={onClose}>
        {card && <p className="bad">{card}</p>}
        <p>{why === 'copy' ? 'The game already has one with nearly the same cards. Add more of your own ideas, then share again.' : `${WHY[why] ?? WHY.other} Change ${what === 'card' ? 'that card' : what ? 'it' : 'the cards'}, then share again.`} You can still play it yourself.</p>
        {what !== 'you' && <button type="button" className="btn big" onClick={() => onChange(id)}>{what === 'card' ? 'Change the card' : 'Change it'}</button>}
        {what === 'you' && <p className="small">Your player name is under your monster on Home, in Account.</p>}
        <div className="quiet">
          <button type="button" onClick={() => { if (share.state === 'no') unshare(id); onClose(); }}>Keep it private</button>
        </div>
      </Sheet>
    );
  }
  if (now === 'checking' && !busy) {
    return (
      <Sheet key="wait" above={<Who p={0} />} title="It’s being checked" onClose={onClose}>
        <p>A person looks at every category before everyone sees it. You can still play it and send it to friends.</p>
        <button type="button" className="btn big" onClick={onClose}>OK</button>
      </Sheet>
    );
  }
  if (asked && share?.state === 'live' && !busy) {
    return (
      <Sheet key="live" above={<Who p={1} />} title="It’s in the community!" onClose={onClose}>
        <p>Anyone can play {own.name} now. You can take it down anytime.</p>
        <button type="button" className="btn big" onClick={onSee}>See it there</button>
        <div className="quiet"><button type="button" onClick={onClose}>Done</button></div>
      </Sheet>
    );
  }
  return (
    <Sheet key="ask" title="Share with everyone?" onClose={onClose}>
      <p>Anyone can find it, play it and save it. This is what they’ll see:</p>
      <div className="as-seen">
        <span className={cx('tile', own.color)}><Icon of={iconOf(own)} /></span>
        <span className="two"><b>{own.name}</b><span>{plural(own.cards.length, 'card')}, by {me.name}</span></span>
      </div>
      <ul className="promise">
        {['No names of people you know', 'Nothing mean or for adults only', 'No phone numbers or addresses'].map((rule) => (
          <li key={rule}><Check className="icon" weight="bold" aria-hidden="true" /> {rule}</li>
        ))}
      </ul>
      <button
        type="button"
        className="btn big"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const answer = await shareWithAll(id);
          setBusy(false);
          setAsked(true);
          setError(answer.error ?? null);
          if (answer.share) {
            const { state, next } = answer.share;
            play((next ?? state) === 'live' ? 'open' : 'select');
            trackEvent('category_shared', { answer: next ?? state });
          }
        }}
      >
        {busy ? 'Checking it…' : 'Share it'}
      </button>
      <p className="wrong" role="status">{trouble(error)}</p>
      <p className="small">A computer reads the cards and your player name first. <a href="/privacy" target="_blank">How that works</a></p>
      <div className="quiet"><button type="button" onClick={onClose}>Not now</button></div>
    </Sheet>
  );
}
