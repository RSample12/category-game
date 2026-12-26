import { useEffect, useRef, useState } from 'react';
import { ShareNetwork } from '@phosphor-icons/react';
import { shareGame, shareUrl } from '../lib/share.js';
import { play } from '../lib/sound.js';
import Icon from './Icon.jsx';

/** Shows a short confirmation when the link was copied instead of shared. */
export default function ShareButton({ where, children }) {
  const [note, setNote] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    play('tap');
    const result = await shareGame(where);
    const msg = result === 'copied' ? 'Link copied. Paste it anywhere.' : result === 'failed' ? shareUrl() : '';
    setNote(msg);
    clearTimeout(timer.current);
    if (msg) timer.current = setTimeout(() => setNote(''), 3500);
  };

  return (
    <>
      <button type="button" className="btn" onClick={onClick}>
        <Icon of={ShareNetwork} /> {children}
      </button>
      <p className="toast" role="status">{note}</p>
    </>
  );
}
