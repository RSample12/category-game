import { useEffect, useRef, useState } from 'react';
import { CaretLeft, MagnifyingGlass, Shuffle, SquaresFour, X } from '@phosphor-icons/react';
import { CATEGORIES, GROUPS, getCategory } from '../data/categories.js';
import { CATEGORY_ICONS } from '../data/categoryIcons.js';
import { findCategories } from '../lib/findCategories.js';
import Critter from './Critter.jsx';
import Icon, { Tick } from './Icon.jsx';
import { cx } from './shared.jsx';

const A_TO_Z = [...CATEGORIES].sort((a, b) => a.name.localeCompare(b.name));
const FILTERS = [{ id: 'all', name: 'All' }, ...[...GROUPS].sort((a, b) => a.name.localeCompare(b.name))];

/** One A to Z list. Themes are filters, not folders, so uneven themes never leave gaps. */
export default function Picker({ s, choose, surprise, onBack, onPlay }) {
  const [theme, setTheme] = useState('all');
  const [query, setQuery] = useState('');
  // Stays on until Back, X or a pick, so the list never moves under a finger when the keyboard closes.
  const [searching, setSearching] = useState(false);
  const input = useRef(null);
  const list = useRef(null);
  const [goTo, setGoTo] = useState(s.categoryId); // scroll this one into view

  useEffect(() => {
    if (goTo) list.current?.querySelector(`[data-id="${goTo}"]`)?.scrollIntoView({ block: 'nearest' });
    setGoTo(null);
  }, [goTo]);

  const stopSearch = () => {
    setQuery('');
    setSearching(false);
    input.current?.blur();
  };
  const pickAndShow = (id) => {
    stopSearch();
    setTheme('all');
    choose(id);
    setGoTo(id);
  };

  const typed = query.trim();
  const results = findCategories(A_TO_Z, typed);
  const shown = A_TO_Z.filter((c) => theme === 'all' || c.themes.includes(theme));

  let body;
  if (typed && results.length === 0) {
    body = (
      <div className="middle none">
        <Critter p={1} />
        <h2>No {typed} here yet</h2>
        <p>Check the spelling or try another word.</p>
        <div className="pair">
          <button type="button" className="btn mint" onClick={stopSearch}>
            <Icon of={SquaresFour} /> See all {CATEGORIES.length}
          </button>
          <button type="button" className="btn" onClick={() => pickAndShow(surprise())}>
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
            <button key={category.id} type="button" onClick={() => pickAndShow(category.id)}>
              <Icon of={CATEGORY_ICONS[category.id]} />
              <span className="two">
                <b>{category.name}</b>
                <span>{card ? `Has ${card}` : category.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <p className="count">{shown.length} categories, A to Z</p>
        <div className="cats" role="radiogroup" aria-label="Categories">
          {shown.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={c.id === s.categoryId}
              data-id={c.id}
              onClick={() => (searching ? pickAndShow(c.id) : choose(c.id))}
            >
              <Icon of={CATEGORY_ICONS[c.id]} />
              <span>{c.name}</span>
              {c.id === s.categoryId && <Tick />}
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="screen panel">
      <header className={cx('picker-top', searching && 'searching')}>
        <button type="button" className="square back" aria-label={searching ? 'Stop searching' : 'Back'} onClick={searching ? stopSearch : onBack}>
          <Icon of={CaretLeft} />
        </button>
        <h1>Pick the lineup</h1>
        <button type="button" className="square mix" aria-label="Surprise me" onClick={() => pickAndShow(surprise())}>
          <Icon of={Shuffle} />
        </button>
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
            aria-label="Search categories or cards"
            placeholder="Search categories or cards"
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
      </header>
      <div className="fill list" ref={list}>
        {body}
      </div>
      {!searching && (
        <div className="foot dark">
          <button type="button" className="btn big" onClick={onPlay}>
            Play {getCategory(s.categoryId).name}
          </button>
        </div>
      )}
    </div>
  );
}
