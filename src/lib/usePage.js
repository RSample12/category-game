import { useCallback, useEffect, useState } from 'react';

/** The pages around the game, in tab order. Each has its own address, so links to it keep working. */
export const PAGES = ['rules', 'about', 'privacy', 'feedback'];

const fromPath = () => {
  const name = window.location.pathname.replace(/^\/|\/$/g, '');
  return PAGES.includes(name) ? name : null;
};

/**
 * Which page is open over the game, or null. The phone's own back gesture closes it in one go,
 * however many tabs were visited.
 */
export function usePage() {
  const [page, setPage] = useState(fromPath);

  useEffect(() => {
    const onPop = () => setPage(fromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((name) => {
    const url = `/${name}`;
    if (window.location.pathname === url) return;
    if (fromPath()) window.history.replaceState(window.history.state, '', url);
    else window.history.pushState({ overGame: true }, '', url);
    setPage(name);
  }, []);

  const close = useCallback(() => {
    if (window.history.state?.overGame) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, '', '/'); // opened straight from a link
    setPage(null);
  }, []);

  return { page, go, close };
}
