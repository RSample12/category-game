import one from '../assets/critters/seat-1.svg';
import two from '../assets/critters/seat-2.svg';
import three from '../assets/critters/seat-3.svg';
import four from '../assets/critters/seat-4.svg';

const SEATS = [one, two, three, four];

/** The monster for a seat. It belongs to the seat, never to the card, so it can't hint at a secret. */
export default function Critter({ p, className = '' }) {
  return <img className={`critter ${className}`} src={SEATS[p]} alt="" draggable="false" />;
}
