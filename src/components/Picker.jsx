import { useEffect, useMemo, useRef, useState } from 'react';
import { CaretLeft, MagnifyingGlass, Shuffle, SquaresFour, X } from '@phosphor-icons/react';
import { A_TO_Z, GROUPS, getCategory } from '../data/categories.js';
import { iconOf } from '../data/categoryIcons.js';
import { COMMUNITY } from '../lib/features.js';
import { findCategories } from '../lib/findCategories.js';
import Critter from './Critter.jsx';
import Icon from './Icon.jsx';
import { cx } from './shared.jsx';
import { isPlayable } from '../data/own.js';
import { useYours } from '../lib/yours.js';
import { play } from '../lib/sound.js';
import Community from './Community.jsx';
import Yours from './Yours.jsx';

const FILTERS = [{ id: 'all', name: 'All' }, ...[...GROUPS].sort((a, b) => a.name.localeCompare(b.name))];

/** Where the list was left, to come back to after playing or changing something. */
let left = { tab: 'ours', sort: 'popular' };

/**
 * Every category. "Ours" is one A to Z list: themes are filters, not folders, so uneven themes never
 * leave gaps. "Community" is what people shared with everyone, with its own search. "Yours" is what you made and saved; search looks through it and ours. `onMake(id or null)` opens
 * the maker; it is absent while in a room. A tap only opens a category (`onOpen(id)`): nothing here is picked,
 * so nothing is marked as picked. `start` is the one to come back to, after playing or changing it.
 */
export default function Picker({ start, startTab, surprise, onBack, onOpen: open, onMake, onAccount }) {
  const { made } = useYours();
  const mine = useMemo(() => made.filter(isPlayable).map((c) => getCategory(c.id)), [made]);
  const [tab, setTab] = useState(startTab ?? (start ? left.tab : 'ours'));
  const [sort, setSort] = useState(startTab === 'community' ? 'new' : left.sort);
  left = { tab, sort };
  const community = COMMUNITY && tab === 'community';
  const [theme, setTheme] = useState('all');
  const [query, setQuery] = useState('');
  // Stays on until Back or X, so the list never moves under a finger when the keyboard closes.
  const [searching, setSearching] = useState(false);
  const input = useRef(null);
  const list = useRef(null);
  const [goTo, setGoTo] = useState(start); // scroll this one into view

  useEffect(() => {
    if (goTo) list.current?.querySelector(`[data-id="${goTo}"]`)?.scrollIntoView({ block: 'nearest' });
    setGoTo(null);
  }, [goTo]);

  const stopSearch = () => {
    setQuery('');
    setSearching(false);
    input.current?.blur();
  };
  const openAny = () => {
    const id = surprise();
    stopSearch();
    setTheme('all');
    setTab(getCategory(id).own && !getCategory(id).pool ? 'yours' : 'ours');
    setGoTo(id);
    open(id);
  };

  const typed = query.trim();
  const results = findCategories([...mine, ...A_TO_Z], typed);
  const shown = A_TO_Z.filter((c) => theme === 'all' || c.themes.includes(theme));

  let body;
  if (community) body = <Community sort={sort} q={searching ? typed : ''} open={open} onNew={() => setSort('new')} />;
  else if (typed && results.length === 0) {
    body = (
      <div className="middle none">
        <Critter p={1} />
        <h2>No {typed} here yet</h2>
        <p>Check the spelling or try another word.</p>
        <div className="pair">
          <button type="button" className="btn mint" onClick={stopSearch}>
            <Icon of={SquaresFour} /> See all
          </button>
          <button type="button" className="btn" onClick={openAny}>
            <Icon of={Shuffle} /> Surprise me
          </button>
        </div>
      </div>
    );
  } else if (typed) {
    body = (
      <>
        <p className="count" role="status">
          {results.length === 1 ? '1 category has a match' : `${results.length} categories have a match`}
        </p>
        <div className="results">
          {results.map(({ category, card }) => (
            <button key={category.id} type="button" onClick={() => open(category.id)}>
              <Icon of={iconOf(category)} />
              <span className="two">
                <b>{category.name}</b>
                <span>{card ? `Has ${card}` : category.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (tab === 'yours' && !searching) {
    body = <Yours open={open} onMake={onMake} onAccount={onAccount} />;
  } else {
    body = (
      <>
        <p className="count">{shown.length} categories, A to Z</p>
        <div className="cats" role="group" aria-label="Categories">
          {shown.map((c) => (
            <button key={c.id} type="button" data-id={c.id} onClick={() => open(c.id)}>
              <Icon of={iconOf(c)} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="screen panel">
      <header className={cx('picker-top', searching ? 'searching' : tab === 'yours' && 'short')}>
        <button type="button" className="square back" aria-label={searching ? 'Stop searching' : 'Back'} onClick={searching ? stopSearch : onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>Categories</h1>
        <button type="button" className="square mix" aria-label="Surprise me" onClick={openAny}>
          <Icon of={Shuffle} />
        </button>
        <div className="seg" role="group" aria-label="Whose categories">
          {[['ours', 'Ours'], ...(COMMUNITY ? [['community', 'Community']] : []), ['yours', 'Yours']].map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                if (tab === id) return;
                play('select');
                setTab(id);
                list.current?.scrollTo(0, 0);
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <label className="search">
          <Icon of={MagnifyingGlass} />
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            maxLength={24}
            aria-label={community ? 'Search the community' : 'Search categories or cards'}
            placeholder={community ? 'Search the community' : 'Search categories or cards'}
            value={query}
            onFocus={() => setSearching(true)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') stopSearch();
            }}
          />
          {searching && (
            <button type="button" aria-label="Clear search" onClick={stopSearch}>
              <Icon of={X} />
            </button>
          )}
        </label>
        {community ? (
          <div className="filters" role="group" aria-label="Order" style={{ '--cols': 2 }}>
            {[['popular', 'Popular'], ['new', 'New']].map(([id, name]) => (
              <button
                key={id}
                type="button"
                aria-pressed={sort === id}
                onClick={() => {
                  setSort(id);
                  list.current?.scrollTo(0, 0);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        ) : (
          <div className="filters" role="group" aria-label="Themes" style={{ '--cols': Math.ceil(FILTERS.length / 2) }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={theme === f.id}
                onClick={() => {
                  setTheme(f.id);
                  list.current?.scrollTo(0, 0);
                }}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className={cx('fill list', tab === 'yours' && !searching && 'yours', community && 'pool')} ref={list}>
        {body}
      </div>
    </div>
  );
}
