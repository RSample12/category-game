/** Every icon in the game: Phosphor, duotone, sized by CSS and silent to screen readers. */
export default function Icon({ of: Glyph, className = '' }) {
  return Glyph ? <Glyph weight="duotone" className={`icon ${className}`} aria-hidden="true" focusable="false" /> : null;
}

/** A heavy tick, for whatever is chosen. */
export const Tick = () => (
  <svg className="icon tick" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
