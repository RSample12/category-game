/** The game still opens at its first address, but what people send from there should point at the real one. */
const FIRST = 'category-game-woad.vercel.app';
const HOME = 'https://playguesswork.app';

/**
 * A full link to send. Each kind has a page of its own so chat apps show the right picture (share-previews.js):
 * /join?room=, /friend?friend= and /category?gift=. Links from before that, like /?room=, open the same.
 */
export const fullLink = (path) => `${window.location.hostname === FIRST ? HOME : window.location.origin}${path}`;
