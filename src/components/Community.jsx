import { useEffect, useState } from 'react';
import { iconOf } from '../data/categoryIcons.js';
import { browse, listKey, toggleKept, useCommunity } from '../lib/community.js';
import { getMade } from '../lib/yours.js';
import { play } from '../lib/sound.js';
import Critter from './Critter.jsx';
import { HeartButton, Row } from './Yours.jsx';

/** Who made it, and how many people kept it. Yours has no heart: you can't keep your own. */
function Saves({ own, saves }) {
  const mine = getMade(own.id);
  if (mine && !mine.from) return <span className="heart still">Yours</span>;
  return <HeartButton id={own.id} name={own.name} className="" count={saves} toggle={() => toggleKept(own)} />;
}

/** Categories other people shared, as a list. `q` searches all of them, and otherwise `sort` is 'popular' or 'new'. */
export default function Community({ sort, q, open, onNew }) {
  const { lists } = useCommunity();
  const list = lists[listKey(sort, q)];
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = async (more) => {
    setBusy(true);
    setError(await browse(sort, q, more));
    setBusy(false);
  };
  useEffect(() => {
    setError(null);
    if (list) return undefined;
    const t = setTimeout(load, q ? 300 : 0); // not for every letter
    return () => clearTimeout(t);
  }, [sort, q, !list]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!list) {
    return (
      <div className="middle none">
        <Critter p={error ? 3 : 1} />
        <p role="status">{!error ? 'Looking…' : error === 'slow' ? 'That was a lot at once. Wait a few minutes and try again.' : 'No connection. Try again in a moment.'}</p>
        {error && <button type="button" className="btn mint" disabled={busy} onClick={() => load()}>Try again</button>}
      </div>
    );
  }
  if (!list.items.length) {
    const popular = !q && sort === 'popular';
    return (
      <div className="middle none">
        <Critter p={1} />
        <h2>{q ? `No ${q} here yet` : popular ? 'Nothing popular yet' : 'Nothing here yet'}</h2>
        <p>{q ? 'Try another word, or make one and share it.' : popular ? 'Save the ones you like and they’ll show up here.' : 'Make a category and be the first to share one.'}</p>
        {popular && <button type="button" className="btn mint" onClick={onNew}>See the new ones</button>}
      </div>
    );
  }
  return (
    <>
      {q && <p className="sr-only" role="status">{list.items.length} found</p>}
      <ul className="rows">
        {list.items.map(({ code, own, saves }) => (
          <Row key={code} id={own.id} color={own.color} icon={iconOf(own)} name={own.name} note={`By ${own.from}`} onClick={() => open(own.id)}>
            <Saves own={own} saves={saves} />
          </Row>
        ))}
      </ul>
      {list.more && (
        <button type="button" className="btn more" disabled={busy} onClick={() => { play('tap'); load(true); }}>
          {busy ? 'One moment…' : error ? 'That didn’t work. Try again' : 'Show more'}
        </button>
      )}
    </>
  );
}
