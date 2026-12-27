/** Saves the game on the phone for playing without signal (offline-worker.js). Waits until the game is on screen. */
export function keepForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const save = () => navigator.serviceWorker.register('/sw.js').catch(() => {}); // it's an extra: the game works without
  if (document.readyState === 'complete') save();
  else window.addEventListener('load', save, { once: true });
}
