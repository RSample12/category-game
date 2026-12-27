/**
 * What's switched off for the first launch. Everything behind these still works and is still tested:
 * set one to true to bring it back. The server doesn't need changing (see docs/LAUNCH.md).
 *   FRIENDS    friends, invites, sending a category by link, and the links themselves
 *   COMMUNITY  categories shared with everyone, their reports, and the owner's checks
 * On the dev server, `localStorage['guesswork:all'] = 1` turns both on. The tests of these parts do that.
 */
const all = import.meta.env.DEV && !!globalThis.localStorage?.getItem('guesswork:all');
export const FRIENDS = all || false;
export const COMMUNITY = all || false;
/** Does anybody else ever see your name and monster? */
export const SOCIAL = FRIENDS || COMMUNITY;
