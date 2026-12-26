import { useEffect, useState } from 'react';

export const cx = (...parts) => parts.filter(Boolean).join(' ');
export const nameOf = (s, p) => (s.names[p] ?? '').trim() || `Player ${p + 1}`;
export const playersOf = (s) => Array.from({ length: s.count }, (_, i) => i);
/** 161000 ms as 2:41, counting a started second as a whole one. */
export const minutes = (ms) => {
  const secs = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * False for a moment after `key` changes. Buttons that sit in the same place on two screens in a row
 * wait for this, so a double tap can't show the next player's secret or start their turn.
 */
export function useSettled(key, ms = 450) {
  const [settled, setSettled] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => setSettled(key), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return settled === key;
}
