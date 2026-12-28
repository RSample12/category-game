/** What the Home ideas share: the title, a card and the buttons. */
import { CaretRight, DotsThree } from '@phosphor-icons/react';
import Icon from '../../src/components/Icon.jsx';
import { cx } from '../../src/components/shared.jsx';
import { A_TO_Z, getCategory } from '../../src/data/categories.js';
import { iconOf } from '../../src/data/categoryIcons.js';

export const N = A_TO_Z.length;
export const START = A_TO_Z.indexOf(getCategory('dogs'));
/** A steady shuffle, so neighbours aren't neighbours in the alphabet. 11 and 40 share no factor. */
export const nth = (k) => A_TO_Z[(((START + k * 11) % N) + N) % N];

export const Title = () => (
  <h1 aria-label="Guesswork">{['Guess', 'work'].map((w) => <span key={w} aria-hidden="true">{[...w].map((l, i) => <i key={i}>{l}</i>)}</span>)}</h1>
);
export const Top = () => (
  <header className="hero"><button type="button" className="more" aria-label="Rules and sound"><DotsThree weight="bold" /></button><Title /></header>
);
export const Ways = () => <div className="foot"><div className="pair"><button type="button" className="btn big">One phone</button><button type="button" className="btn big mint">Online</button></div></div>;
export const All = () => <button type="button" className="link">See all 40 <CaretRight weight="bold" aria-hidden="true" /></button>;
export const Card = ({ c }) => (
  <><span className={c.themes[0]}><Icon of={iconOf(c)} /></span><b className={cx(c.name.length > 13 && 'long')}>{c.name}</b></>
);
