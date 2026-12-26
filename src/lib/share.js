import { trackEvent } from './analytics.js';
import { fullLink } from './site.js';

const TITLE = 'Guesswork';
const TEXT = '2–4 players. Can you guess my pick?';

/** The link people receive. `ref=share` lets analytics tell shared visits apart. */
export function shareUrl() {
  return fullLink('/?ref=share');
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
