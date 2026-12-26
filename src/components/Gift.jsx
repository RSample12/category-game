import { useEffect, useState } from 'react';
import { BookOpen, Flag, Heart } from '@phosphor-icons/react';
import { getCategory, lend } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { cleanOwn, isPlayable } from '../data/own.js';
import { openGift } from '../lib/account.js';
import { getMade, keepMade } from '../lib/yours.js';
import { trackEvent } from '../lib/analytics.js';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import Inside from './Inside.jsx';
import Report from './Report.jsx';
import { cx, plural } from './shared.jsx';

/** What a friend's link opens. No account needed. `onDone(id)` gets the category if it was kept. */
export default function Gift({ code, onDone }) {
  const [gift, setGift] = useState(null); // { own, by } | { error }
  const [looking, setLooking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const load = async () => {
    setGift(null);
    const answer = await openGift(code);
    const own = cleanOwn(answer.own);
    if (!own || !isPlayable(own)) return setGift({ error: answer.error ?? 'gone' });
    lend(own);
    play('open');
    return setGift({ own, by: answer.by });
  };
  useEffect(() => {
    load();
    return () => lend(null);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!gift) return <div className="screen rays leave"><div className="fill middle"><p className="say" role="status">Opening…</p></div></div>;
  if (gift.error) {
    const offline = gift.error !== 'gone';
    const slow = gift.error === 'slow';
    return (
      <div className="screen rays leave">
        <div className="fill middle">
          <Critter p={3} />
          <h1>{slow ? 'Too many tries' : offline ? 'No connection' : 'This link doesn’t work anymore'}</h1>
          <p className="say">{slow ? 'Wait a few minutes, then try again.' : offline ? 'Check your signal and try again.' : 'The category was deleted or taken down.'}</p>
        </div>
        <div className="foot">
          {offline && <button type="button" className="btn big" onClick={load}>Try again</button>}
          <button type="button" className={cx('btn big', offline && 'plain')} onClick={() => onDone(null)}>Go to the game</button>
        </div>
      </div>
    );
  }
  const { own, by } = gift;
  const mine = getMade(own.id);
  const isMine = mine && !mine.from; // opening your own link must not swap yours for a copy
  const keep = (
    <button
      type="button"
      className="btn big"
      onClick={() => {
        if (!isMine) {
          keepMade(own);
          trackEvent('category_kept');
        }
        play('select');
        onDone(own.id);
      }}
    >
      {isMine ? 'Play it' : <><Heart className="icon" weight="fill" aria-hidden="true" /> Keep it</>}
    </button>
  );
  return (
    <>
      <div className="screen rays gift" ref={(el) => { if (el) el.inert = looking || reporting; }}>
        <div className="topbar">
          <span className="grow" />
          {!isMine && (
            <button type="button" className="square" aria-label="Report this category" onClick={() => { play('open'); setReporting(true); }}>
              <Icon of={Flag} />
            </button>
          )}
        </div>
        <div className="fill middle">
          <h1>{isMine ? 'You made this one' : `${by.name} made a category for you`}</h1>
          <div className="held">
            <Critter p={by.monster} />
            <span className={cx('face', own.color)}>
              <span className="art"><Icon of={iconOf(own)} /></span>
              <b className={cx(own.name.length > 12 && 'long')}>{own.name}</b>
            </span>
          </div>
          <p className="say">{plural(own.cards.length, 'card')}. {isMine ? 'Friends see this when they open your link.' : 'Keep it and you’ll find it in Yours.'}</p>
        </div>
        <div className="foot dark">
          {keep}
          <div className="quiet">
            <button type="button" onClick={() => { play('open'); setLooking(true); }}><Icon of={BookOpen} /> See the cards</button>
            {!isMine && <button type="button" onClick={() => { play('close'); onDone(null); }}>No thanks</button>}
          </div>
        </div>
      </div>
      {reporting && <Report code={code} onClose={() => { play('close'); setReporting(false); }} onDone={() => onDone(null)} />}
      {looking && getCategory(own.id) && (
        <Inside id={own.id} onBack={() => { play('close'); setLooking(false); }}>{keep}</Inside>
      )}
    </>
  );
}
