import { useEffect, useRef } from 'react';
import { House, Play } from '@phosphor-icons/react';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';

/** Asks before leaving, so a stray tap can never throw away a game. The game behind it is inert. */
export default function LeaveGame({ p, title = 'Leave this game?', text = 'It ends for everyone, and you can’t come back to it.', stayLabel = 'Keep playing', stayIcon = Play, leaveLabel = 'Leave and go home', leaveIcon = House, onStay, onLeave }) {
  const stay = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    stay.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && onStay();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // the game is still inert while this screen is being taken away
      requestAnimationFrame(() => previous?.focus?.({ preventScroll: true }));
    };
  }, [onStay]);
  return (
    <div className="screen rays leave" role="alertdialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-desc">
      <div className="fill middle">
        <Critter p={p} />
        <h1 id="leave-title">{title}</h1>
        <p className="say" id="leave-desc">{text}</p>
      </div>
      <div className="foot">
        <button type="button" className="btn big plain" onClick={onLeave}>
          <Icon of={leaveIcon} /> {leaveLabel}
        </button>
        <button type="button" className="btn big" ref={stay} onClick={onStay}>
          <Icon of={stayIcon} /> {stayLabel}
        </button>
      </div>
    </div>
  );
}
