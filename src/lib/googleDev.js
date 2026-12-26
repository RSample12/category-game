/** Stands in for Google in the dev server and the tests. Never in a build: see lib/account.js. */
const WHO = 'guesswork:dev-who';
export const ready = async () => {};
export const token = async () => (localStorage.getItem(WHO) ? `dev:${localStorage.getItem(WHO)}` : null);
export const signIn = async () => {
  const who = window.devWho ?? 'bo';
  if (who === 'closed' || who === 'blocked') throw { code: `auth/popup-${who === 'closed' ? 'closed-by-user' : 'blocked'}` };
  localStorage.setItem(WHO, who);
};
export const leave = async () => localStorage.removeItem(WHO);
export const confirm = async () => {};
export const erase = leave;
