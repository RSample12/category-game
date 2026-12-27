import { ChatCircleDots, Stamp } from '@phosphor-icons/react';
import { exampleFor } from '../data/questions.js';
import { read, write } from '../lib/storage.js';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';

const SEEN = 'guesswork:helped';
export const needsHelp = () => read(SEEN) === null;
export const helped = () => write(SEEN, '1');

/** What to do, over the first turn somebody takes on this phone. */
export default function FirstTurn({ asks, categoryId, onClose }) {
  const example = exampleFor(categoryId);
  const steps = [
    { name: `Ask ${asks} out loud`, text: example ? `Like “${example}”` : 'Anything they can answer with yes or no.', icon: ChatCircleDots },
    { name: 'Rule out', text: 'Tap every card it can’t be. Then end your turn.', icon: Stamp },
  ];
  return (
    <Sheet title="Your first turn" onClose={onClose}>
      {steps.map((x) => (
        <div className="step" key={x.name}>
          <span className="tile cool">
            <Icon of={x.icon} />
          </span>
          <span className="two">
            <b>{x.name}</b>
            <span>{x.text}</span>
          </span>
        </div>
      ))}
      <button type="button" className="btn big" onClick={onClose}>Got it</button>
    </Sheet>
  );
}
