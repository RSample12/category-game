/**
 * Privacy-friendly analytics: no cookies, no accounts, no personal data. It never runs in
 * development, and any failure is swallowed so it can never break the game.
 *
 * Vercel Web Analytics counts page views. It's also sent a few events (trackEvent), which only
 * paid plans record. So games are counted by our own server too (trackGame, server/counts.js).
 */
import { inject, track } from '@vercel/analytics';
import { publicId } from '../data/categories.js';
import { limitOf } from '../game/engine.js';
import { SITE } from './server.js';

export function startAnalytics() {
  try {
    if (import.meta.env.PROD) inject({ mode: 'production', beforeSend: (e) => ({ ...e, url: e.url.replace(/([?&])(room|gift|friend)=[^&#]*/i, '$1$2') }) }); // a room's code and a friend's links stay private;
  } catch {
    /* analytics is optional */
  }
}

export function trackEvent(name, props) {
  try {
    if (import.meta.env.PROD) track(name, props);
    else (window.tracked ??= []).push({ name, ...props }); // for the tests: nothing is sent in development
  } catch {
    /* analytics is optional */
  }
}

/** `event` is started, rematch or finished. */
export function trackGame(event, game, online = false) {
  const kind = { category: publicId(game.categoryId), players: game.count };
  const mode = game.count > 2 ? game.rules : game.duel;
  trackEvent(`${online ? 'room' : 'game'}_${event}`, { ...kind, rules: mode, timer: limitOf(game) });
  count({ event, mode, online, ...kind });
}

/** `screen`: where the game stopped drawing. Never what the mistake was, or anything about the player. */
export function trackCrash(screen) {
  trackEvent('crashed', { screen });
  count({ event: 'crashed', screen });
}

function count(line) {
  if (!import.meta.env.PROD) return;
  // As plain text, so the browser doesn't ask for permission first. `keepalive`: also if the game is closed right after.
  fetch(`${SITE}/functions/v1/count`, { method: 'POST', body: JSON.stringify(line), keepalive: true }).catch(() => {});
}
