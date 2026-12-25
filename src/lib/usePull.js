import { useEffect } from 'react';

const MOST = 28; // px the page gives, however far the finger goes

/** How far the page gives for a finger that moved `dy` px down: easy at first, then stiff. */
export const give = (dy) => (dy > 0 ? MOST * (1 - Math.exp(-dy / 110)) : 0);

/**
 * Dragging down on `ref` sets --pull (px) on it, and lets go with the class "let-go" for the spring
 * back. It only watches: the browser's own pull to refresh still does the refreshing.
 */
export function usePull(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let from = null;
    const start = (e) => {
      const scrolled = e.target.closest?.('.fill')?.scrollTop > 0;
      from = e.touches.length === 1 && !scrolled ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const move = (e) => {
      if (!from) return;
      const dy = e.touches[0].clientY - from.y;
      if (Math.abs(e.touches[0].clientX - from.x) > Math.abs(dy)) return;
      el.classList.remove('let-go');
      el.style.setProperty('--pull', give(dy).toFixed(1));
    };
    const end = () => {
      if (!from) return;
      from = null;
      el.classList.add('let-go');
      el.style.setProperty('--pull', '0');
    };
    const on = { passive: true };
    el.addEventListener('touchstart', start, on);
    el.addEventListener('touchmove', move, on);
    el.addEventListener('touchend', end, on);
    el.addEventListener('touchcancel', end, on); // the browser took over to refresh
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [ref]);
}
