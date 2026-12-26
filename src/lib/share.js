import { trackEvent } from './analytics.js';

const TITLE = 'Guess Deck';
const TEXT = '2–4 players. Can you guess my pick?';

/** The link people receive. Uses whatever domain the game is served from, so it keeps
 *  working if the site moves. `ref=share` lets analytics tell shared visits apart. */
export function shareUrl() {
  return `${window.location.origin}/?ref=share`;
}

/**
 * Opens the phone's native share sheet when there is one, otherwise copies the link.
 * Resolves to 'shared' | 'copied' | 'cancelled' | 'failed'.
 */
export async function shareGame(where) {
  const how = await shareLink({ title: TITLE, text: TEXT, url: shareUrl() });
  if (how === 'shared' || how === 'copied') trackEvent('share', { where, method: how === 'shared' ? 'sheet' : 'copy' });
  return how;
}

export async function shareLink({ title, text, url }) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
    /* any other failure: fall through to copying */
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
