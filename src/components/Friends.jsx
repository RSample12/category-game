import { useEffect, useState } from 'react';
import { CaretLeft, CaretRight, Check, PaperPlaneTilt, Plus, ShareNetwork } from '@phosphor-icons/react';
import { iconOf } from '../data/categoryIcons.js';
import { isPlayable } from '../data/own.js';
import { trouble } from './Account.jsx';
import { useAccount } from '../lib/account.js';
import { trackEvent } from '../lib/analytics.js';
import { inviteLink, loadCircle, sendTo, unfriend, useCircle } from '../lib/friends.js';
import { shareLink } from '../lib/share.js';
import { play } from '../lib/sound.js';
import { useYours } from '../lib/yours.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import { cx, plural } from './shared.jsx';

const Face = ({ monster }) => <span className="tile face-of"><Critter p={monster} /></span>;

/** One tap sends it. After that it says so, and stays that way while the sheet is open. */
export function SendButton({ friend, id, label, onTrouble }) {
  const [state, setState] = useState(null); // 'busy' | 'sent'
  return (
    <button
      type="button"
      className={cx('btn', state === 'sent' && 'mint')}
      aria-label={state === 'sent' ? `Sent ${label}` : `Send ${label}`}
      aria-disabled={!!state}
      onClick={async () => {
        if (state) return;
        setState('busy');
        onTrouble(null);
        const error = await sendTo(friend.key, id);
        setState(error ? null : 'sent');
        if (error) {
          onTrouble(error);
          return;
        }
        play('select');
        trackEvent('category_sent', { how: 'friend' });
      }}
    >
      {state === 'sent' ? <><Check className="icon" weight="bold" aria-hidden="true" /> Sent</> : state ? 'Sending' : 'Send'}
    </button>
  );
}

/** Every friend with a Send button, for one category. */
export function SendList({ id, onTrouble }) {
  const { friends } = useCircle();
  return (
    <ul className="rows many">
      {friends.map((f) => (
        <li className="row" key={f.key}>
          <span className="grow"><Face monster={f.monster} /><span className="two"><b>{f.name}</b></span></span>
          <SendButton friend={f} id={id} label={`to ${f.name}`} onTrouble={onTrouble} />
        </li>
      ))}
    </ul>
  );
}

function Gift({ gift, from, onGift }) {
  return (
    <li className="row">
      <span className={cx('grow', gift.color)}>
        <span className="tile"><Icon of={iconOf(gift)} /></span>
        <span className="two"><b>{gift.name}</b><span>{plural(gift.cards, 'card')}{from && `, from ${from}`}</span></span>
      </span>
      <button type="button" className="btn mint" aria-label={`Open ${gift.name}`} onClick={() => onGift(gift.code)}>Open</button>
    </li>
  );
}

function Add({ onClose }) {
  const [link, setLink] = useState({});
  const [note, setNote] = useState('');
  const get = async (fresh) => {
    setLink({});
    setNote('');
    setLink(await inviteLink(fresh));
    if (fresh) setNote('Here’s a new link. The old one stopped working.');
  };
  useEffect(() => {
    get(false);
  }, []);
  return (
    <Sheet title="Add a friend" onClose={onClose}>
      <p>Send them your invite link. When they open it and sign in, you’re friends.</p>
      <button
        type="button"
        className="btn big mint"
        disabled={!link.url && !link.error}
        onClick={async () => {
          if (link.error) {
            get(false);
            return;
          }
          play('tap');
          const how = await shareLink({ title: 'Guesswork', text: 'Be my friend on Guesswork!', url: link.url });
          setNote(how === 'copied' ? 'Link copied. Paste it to a friend.' : how === 'failed' ? link.url : '');
          if (how === 'shared' || how === 'copied') trackEvent('invite_sent');
        }}
      >
        {link.error ? 'Try again' : link.url ? <><Icon of={ShareNetwork} /> Send the invite</> : 'One moment…'}
      </button>
      <p className={link.error ? 'wrong' : ''} role="status">{link.error ? trouble(link.error) : note}</p>
      <p className="small">Anyone with the link can add you. If it got around, get a new one and the old one stops.</p>
      <div className="quiet">
        <button type="button" disabled={!link.url} onClick={() => get(true)}>Get a new link</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

function Friend({ friend, onGift, onMake, onClose }) {
  const { gifts } = useCircle();
  const made = useYours().made.filter((c) => !c.from && isPlayable(c));
  const [step, setStep] = useState(null); // 'send' | 'remove' | 'block'
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const to = (next) => {
    play('open');
    setError(null);
    setStep(next);
  };
  const stay = () => {
    play('close');
    setError(null);
    setStep(null);
  };
  const { name, monster, key } = friend;
  if (step === 'send') {
    return (
      <Sheet key="send" title={`Send to ${name}`} onClose={onClose}>
        {made.length ? (
          <ul className="rows many">
            {made.map((c) => (
              <li className="row" key={c.id}>
                <span className={cx('grow', c.color)}>
                  <span className="tile"><Icon of={iconOf(c)} /></span>
                  <span className="two"><b>{c.name}</b><span>{plural(c.cards.length, 'card')}</span></span>
                </span>
                <SendButton friend={friend} id={c.id} label={c.name} onTrouble={setError} />
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p>You can send the categories you make. You don’t have one yet.</p>
            <button type="button" className="btn big mint" onClick={onMake}><Icon of={Plus} /> Make a category</button>
          </>
        )}
        <p className="wrong" role="status">{trouble(error)}</p>
        <div className="quiet"><button type="button" onClick={stay}>Back</button></div>
      </Sheet>
    );
  }
  if (step) {
    const block = step === 'block';
    return (
      <Sheet key={step} title={`${block ? 'Block' : 'Remove'} ${name}?`} onClose={onClose}>
        <p>{block ? 'You won’t be friends, and your invite link won’t work for them. They aren’t told.' : 'You won’t be on each other’s lists anymore. They aren’t told.'}</p>
        <p className="small">{block ? 'Changed your mind later? Open an invite link from them.' : 'You can be friends again with an invite link. Categories you kept stay.'}</p>
        <button type="button" className="btn big" onClick={stay}>Stay friends</button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const problem = await unfriend(key, block);
            setBusy(false);
            if (problem) setError(problem);
            else onClose();
          }}
        >
          {busy ? 'One moment…' : block ? 'Block' : 'Remove'}
        </button>
        <p className="wrong" role="status">{trouble(error)}</p>
      </Sheet>
    );
  }
  const theirs = gifts.filter((g) => g.key === key);
  return (
    <Sheet key="friend" title={<span className="tagged"><Critter p={monster} /><span>{name}</span></span>} onClose={onClose}>
      {theirs.length > 0 && <ul className="rows many">{theirs.map((g) => <Gift key={g.code} gift={g} onGift={onGift} />)}</ul>}
      <button type="button" className="btn big" onClick={() => to('send')}><Icon of={PaperPlaneTilt} /> Send a category</button>
      <div className="quiet">
        <button type="button" onClick={() => to('remove')}>Remove</button>
        <button type="button" onClick={() => to('block')}>Block</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Sheet>
  );
}

/** You, what friends sent, and everybody. `onGift(code)` opens something they sent. */
export default function Friends({ onBack, onAccount, onGift, onMake }) {
  const me = useAccount();
  const { friends, gifts, ready } = useCircle();
  const [sheet, setSheet] = useState(null); // 'add', or a friend's key
  const [error, setError] = useState(null);
  const load = () => {
    setError(null);
    loadCircle().then(setError);
  };
  useEffect(load, []);
  useEffect(() => {
    if (!me) onBack(); // signed out, or the account is gone
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return null;
  const open = (which) => {
    play('open');
    setSheet(which);
  };
  const close = () => {
    play('close');
    setSheet(null);
  };
  const friend = friends.find((f) => f.key === sheet);
  return (
    <>
      <div className="screen panel" ref={(el) => { if (el) el.inert = sheet === 'add' || !!friend; }}>
        <header className="titlebar">
          <button type="button" className="square" aria-label="Back" onClick={onBack}>
            <Icon of={CaretLeft} />
          </button>
          <h1>Friends</h1>
        </header>
        <div className="fill list yours friends">
          <div className="mine">
            <Critter p={me.monster} />
            <span className="two"><b>{me.name}</b><span>That’s you</span></span>
            <button type="button" className={cx('btn', me.reports > 0 && 'mint')} onClick={() => onAccount('me')}>{me.reports > 0 ? `To check: ${me.reports}` : 'Account'}</button>
          </div>
          <button type="button" className="btn tall mint" onClick={() => open('add')}>
            <Plus className="icon" weight="bold" aria-hidden="true" /> Add a friend
          </button>
          {gifts.length > 0 && (
            <>
              <h2>New for you</h2>
              <ul className="rows">
                {gifts.map((g) => <Gift key={g.code} gift={g} from={friends.find((f) => f.key === g.key)?.name} onGift={onGift} />)}
              </ul>
            </>
          )}
          <h2>Your friends</h2>
          {friends.length > 0 ? (
            <ul className="rows">
              {friends.map((f) => (
                <li className="row" key={f.key}>
                  <button type="button" className="grow" onClick={() => open(f.key)}>
                    <Face monster={f.monster} />
                    <span className="two"><b>{f.name}</b></span>
                    <CaretRight className="icon go" weight="bold" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : ready || error ? (
            <div className="blank">
              <Critter p={2} />
              <p role="status">{error ? trouble(error) : 'Nobody yet. Send your invite link, and trade the categories you make.'}</p>
            </div>
          ) : (
            <p role="status">Looking…</p>
          )}
          {error && <button type="button" className="btn" onClick={load}>Try again</button>}
        </div>
      </div>
      {sheet === 'add' && <Add onClose={close} />}
      {friend && <Friend friend={friend} onGift={onGift} onMake={onMake} onClose={close} />}
    </>
  );
}
