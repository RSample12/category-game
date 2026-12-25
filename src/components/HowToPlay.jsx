import { CaretLeft, ChatCircleDots, ChatText, Crosshair, Info, ShieldCheck, Stamp } from '@phosphor-icons/react';
import Icon from './Icon.jsx';
import ShareButton from './ShareButton.jsx';

const STEPS = [
  { icon: ChatCircleDots, name: 'Ask', text: 'One yes/no question, out loud.' },
  { icon: Stamp, name: 'Rule out', text: 'Stamp every card it can’t be.' },
  { icon: Crosshair, name: 'Or guess', text: 'Name their secret before they name yours.', hot: true },
];

const PAGES = [
  { icon: Info, name: 'About', href: '/about' },
  { icon: ShieldCheck, name: 'Privacy', href: '/privacy' },
  { icon: ChatText, name: 'Feedback', href: '/about#feedback' },
];

export default function HowToPlay({ onBack }) {
  return (
    <div className="screen panel">
      <header className="titlebar">
        <button type="button" className="square" aria-label="Back" onClick={onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>How to play</h1>
      </header>
      <div className="fill list help">
        {STEPS.map((x) => (
          <div className="step" key={x.name}>
            <span className={x.hot ? 'tile' : 'tile cool'}>
              <Icon of={x.icon} />
            </span>
            <span className="two">
              <b>{x.name}</b>
              <span>{x.text}</span>
            </span>
          </div>
        ))}
        <h2>Good to know</h2>
        <p>You rule out or guess in a turn, never both.</p>
        <p>You can undo a stamp until your turn ends. Then it locks.</p>
        <p>Down to one card? End your turn, then guess it on your next one.</p>
        <p>A wrong guess ends your turn and rules that card out. Run out of cards and you’re out.</p>
        <p>With 3 or 4 players, you question the next player in the list. The game always tells you who.</p>
        <div className="end">
          <ShareButton where="setup">Share the game</ShareButton>
          <nav aria-label="More">
            {PAGES.map((x) => (
              <a key={x.name} href={x.href}>
                <Icon of={x.icon} /> {x.name}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
