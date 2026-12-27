/**
 * Keeps a copy of the game on the phone, so playing on one phone works without signal. The build puts this at
 * /sw.js, with GAME (which files, from offline.js) on top. Only the page and its own files go through here:
 * rooms, sign-in, counting and everything else are left alone.
 */
const { id, main, files } = self.GAME;
const COPY = `guesswork-${id}`;
const PAGES = /^\/(rules|about|privacy|feedback|join|friend|category)?$/; // all of them are the same page
const PATIENCE = 3000; // ms for a page on a bad connection, before the copy opens instead

self.addEventListener('install', (event) => event.waitUntil(save()));

async function save() {
  const page = await fetch('/', { cache: 'no-cache' });
  // Shipped again in the meantime? Then the page and the files don't belong together. The browser tries again later.
  if (!page.ok || page.redirected || !(await page.clone().text()).includes(main)) throw new Error('not this version');
  const copy = await caches.open(COPY);
  await copy.addAll(files);
  await copy.put('/', page);
}

// A new copy takes over once every tab with the old one is closed, so no open game loses its files.
self.addEventListener('activate', (event) => event.waitUntil(tidy()));

async function tidy() {
  for (const name of await caches.keys()) if (name.startsWith('guesswork-') && name !== COPY) await caches.delete(name);
}

const saved = (what) => caches.match(what, { cacheName: COPY, ignoreVary: true });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && PAGES.test(url.pathname)) event.respondWith(open(request));
  else if (files.includes(url.pathname)) event.respondWith(saved(url.pathname).then((hit) => hit ?? fetch(request)));
});

/** The newest page, as always. The copy is only for when that fails or takes too long. */
async function open(request) {
  const fresh = fetch(request);
  const late = new Promise((ok) => setTimeout(ok, PATIENCE));
  const page = await Promise.race([fresh, late]).catch(() => null);
  if (page && page.status < 500) return page;
  return (await saved('/')) ?? fresh;
}
