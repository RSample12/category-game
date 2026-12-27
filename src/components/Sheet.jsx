import { useEffect, useId, useRef } from 'react';

/** Slides up over the screen. `above` goes over the title. Tapping beside it or Escape closes it; what's behind must be inert. */
export default function Sheet({ title, above, onClose, children }) {
  const id = useId();
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const opener = document.activeElement;
    box.current.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // not for the screen behind
      close.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      requestAnimationFrame(() => document.activeElement === document.body && opener?.focus?.({ preventScroll: true }));
    };
  }, []);
  return (
    <div className="over-all" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="slip" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={box}>
        {above}
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
