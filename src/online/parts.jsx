import { CaretLeft } from '@phosphor-icons/react';
import Icon from '../components/Icon.jsx';
import { cx } from '../components/shared.jsx';

export const CODE_LENGTH = 4;

export function BackBar({ title, onBack, children }) {
  return (
    <header className="titlebar">
      <button type="button" className="square" aria-label="Back" onClick={onBack}>
        <Icon of={CaretLeft} />
      </button>
      <h1>{title}</h1>
      {children}
    </header>
  );
}

/** The room code, written like the game's title. */
export const Code = ({ code }) => (
  <div className="code" aria-hidden="true">
    {Array.from({ length: CODE_LENGTH }, (_, i) => (
      <b key={i} className={cx(!code[i] && 'none')}>
        {code[i]}
      </b>
    ))}
  </div>
);
