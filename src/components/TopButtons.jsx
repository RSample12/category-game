import { useState } from 'react';
import { House, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react';
import { isMuted, setMuted, unlock, play } from '../lib/sound.js';
import Icon from './Icon.jsx';

/** Mute switch. The choice is remembered. */
export function SoundButton() {
  const [muted, setMutedState] = useState(isMuted());
  const toggle = () => {
    const next = !muted;
    unlock();
    setMuted(next);
    setMutedState(next);
    if (!next) play('select'); // a tick confirms sound is back on
  };
  return (
    <button
      type="button"
      className="square"
      aria-label={muted ? 'Sound off. Turn sound on' : 'Sound on. Mute sound'}
      onClick={toggle}
    >
      <Icon of={muted ? SpeakerSlash : SpeakerHigh} />
    </button>
  );
}

/** Home and sound, in the same corner of every screen during a game. */
export default function TopButtons({ onHome, homeLabel = 'Home. Leave this game' }) {
  return (
    <>
      <button type="button" className="square" aria-label={homeLabel} onClick={onHome}>
        <Icon of={House} />
      </button>
      <SoundButton />
    </>
  );
}
