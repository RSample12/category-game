import Critter from './Critter.jsx';

/** A short beat while the cards land. App moves on by itself. */
export default function Dealing({ one, count, categoryName }) {
  return (
    <div className="screen rays dealing">
      <header>
        <h1>Dealing!</h1>
        <p>{one ? 'One secret' : 'Everyone gets a secret'} from {categoryName}.</p>
      </header>
      <div className="fan" aria-hidden="true">
        {Array.from({ length: one ? 1 : count }, (_, i) => (
          <i key={i} style={{ '--at': one ? 0 : i - (count - 1) / 2, '--i': i }}>
            ?
          </i>
        ))}
      </div>
      <div className="lineup" aria-hidden="true">
        {Array.from({ length: count }, (_, p) => (
          <Critter key={p} p={p} />
        ))}
      </div>
    </div>
  );
}
