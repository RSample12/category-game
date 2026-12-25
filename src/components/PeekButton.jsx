import { useRef, useState } from 'react';
import { Fingerprint } from '@phosphor-icons/react';
import { play } from '../lib/sound.js';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';

/** Hold to see a secret. Letting go, leaving the button or losing focus hides it. */
export default function PeekButton({ secretName, label, owner, ariaLabel, className = '' }) {
  const [show, setShow] = useState(false);
  const shown = useRef(false); // up, leave and blur can all fire for one release: one sound
  const set = (next) => {
    if (shown.current !== next) play(next ? 'peek' : 'unpeek');
    shown.current = next;
    setShow(next);
  };
  const hide = () => set(false);
  return (
    <button
      type="button"
      className={cx('btn peek', show && 'show', className)}
      aria-label={ariaLabel} // stays the same while shown, so the secret is never read out loud
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        set(true);
      }}
      onPointerUp={hide}
      onPointerCancel={hide}
      onPointerLeave={hide}
      onBlur={hide}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && set(!show)} // keyboard: toggle
    >
      {show ? (
        <span>
          {owner}: <b>{secretName}</b>
        </span>
      ) : (
        <>
          <Icon of={Fingerprint} /> {label}
        </>
      )}
    </button>
  );
}
