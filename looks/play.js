/* global CATEGORIES */
/**
 * The rules of a pared-down two-player game, shared by the Mumzle and Hunkahunch prototypes.
 * Each prototype brings `views` (a function per screen, returning HTML) and its own look.
 * A tap on anything with data-do="name" runs that step.
 */
// eslint-disable-next-line no-unused-vars -- each prototype's index.html calls it
const play = ({ views, curtain, onCategory, onShow = () => {} }) => {
  const app = document.getElementById('app');
  const say = document.getElementById('say');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let S = { at: 'home', cat: 0, names: ['Priya', 'Bo'] };
  let live = null;
  let busy = false;

  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const G = {
    app,
    get S() { return S; },
    get title() { return esc(CATEGORIES[S.cat][0]); },
    items: () => CATEGORIES[S.cat][1],
    item: (k) => esc(CATEGORIES[S.cat][1][k]),
    left: (p) => CATEGORIES[S.cat][1].length - S.out[p].length,
    nm: (p) => esc(S.names[p]),
    /** The 21 cards. `width` is a card's share of the screen in cqw, `pad` its side padding, `size` the biggest letters. */
    board: ({ width = 33.3, pad = 26, wide = 0.56 } = {}) => G.items().map((n, k) => `<button class="c" data-do="card" data-n="${k}" style="font-size:min(var(--f,16px),calc((${width}cqw - ${pad}px)/${(Math.max(...n.split(/[\s-]/).map((x) => x.length)) * wide).toFixed(2)}))"><span>${esc(n)}</span></button>`).join(''),
    sureNote: () => (G.left(S.p) === 1 ? 'It’s your last card. Wrong, and you lose.' : 'Right, and you win. Wrong, and your turn ends.'),
  };

  /** Biggest size at which every word fits the width and the block fits its share of the height. */
  const fit = (root) => root.querySelectorAll('.fit').forEach((h) => {
    const tall = app.clientHeight * h.dataset.tall;
    for (let n = +h.dataset.max; n > 18; n -= 1) {
      h.style.fontSize = `${n}px`;
      if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= tall) break;
    }
  });
  G.fit = fit;

  const paint = () => {
    live.classList.toggle('aim', S.aim);
    live.querySelectorAll('.c').forEach((c, k) => {
      const o = S.out[S.p].includes(k);
      c.classList.toggle('out', o);
      c.setAttribute('aria-pressed', o);
    });
    live.querySelector('#left').textContent = `${G.left(S.p)} left, turn ${S.turn}`;
    live.querySelector('#tip').textContent = S.aim ? `Tap the card you think ${S.names[1 - S.p]} has.` : `Ask ${S.names[1 - S.p]} a yes/no question.`;
    live.querySelector('#aim').textContent = S.aim ? 'Cancel' : 'Guess';
    live.querySelector('[data-do=end]').disabled = S.aim;
  };
  const put = () => {
    live?.remove();
    say.insertAdjacentHTML('beforebegin', views[S.at](G));
    live = say.previousElementSibling;
    fit(live);
    if (S.at === 'turn') paint();
    onShow(G, live);
  };
  /** `covered`: the curtain closes over the old screen before the new one appears, so a secret is never uncovered. */
  const show = (at, covered) => {
    S.at = at;
    if (!live || !covered || still) { put(); return; }
    busy = true;
    live.inert = true;
    app.insertAdjacentHTML('beforeend', curtain.html(G));
    const c = app.lastElementChild;
    setTimeout(() => { put(); c.classList.add('open'); }, curtain.shut);
    setTimeout(() => { c.remove(); busy = false; }, curtain.shut + curtain.open);
  };

  let hush;
  const tell = (t) => { say.textContent = t; say.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => say.classList.remove('on'), 2200); };
  const pass = (note) => { S.note = note; S.p = 1 - S.p; S.turn += 1; show('pass', true); };
  const step = (d) => { S.cat = (S.cat + d + CATEGORIES.length) % CATEGORIES.length; onCategory(G, live, d); };

  const DO = {
    home: () => show('home', true),
    all: () => { show('all'); live.querySelector(`[data-n="${S.cat}"]`)?.scrollIntoView({ block: 'center' }); },
    pick: (b) => { S.cat = +b.dataset.n; show('home'); },
    next: () => step(1),
    prev: () => step(-1),
    online: () => tell('Online isn’t in this prototype. Try One phone.'),
    setup: () => show('setup', true),
    deal: () => {
      S.names = S.names.map((n, p) => n.trim() || `Player ${p + 1}`);
      const n = G.items().length;
      const a = Math.floor(Math.random() * n);
      Object.assign(S, { secret: [a, (a + 1 + Math.floor(Math.random() * (n - 1))) % n], out: [[], []], p: 0, turn: 1, note: '', aim: false });
      show('hand', true);
    },
    secret: () => show('secret'),
    hide: () => { const last = S.p === 1; S.p = last ? 0 : 1; show(last ? 'pass' : 'hand', true); },
    turn: () => { S.aim = false; S.was = G.left(S.p); show('turn'); },
    aim: () => { S.aim = !S.aim; paint(); },
    card: (b) => {
      const k = +b.dataset.n;
      const o = S.out[S.p];
      if (S.aim) { if (!o.includes(k)) { S.pick = k; show('sure'); } return; }
      if (o.includes(k)) S.out[S.p] = o.filter((x) => x !== k);
      else if (G.left(S.p) > 1) o.push(k);
      else tell('That’s your last card. Tap Guess.');
      paint();
    },
    back: () => { S.aim = false; show('turn'); },
    end: () => { const n = Math.max(0, S.was - G.left(S.p)); pass(n ? `${G.nm(S.p)} ruled out ${many(n, 'card')}.` : `${G.nm(S.p)} ruled nothing out.`); },
    guess: () => {
      const it = G.item(S.pick);
      const me = S.p;
      S.aim = false;
      const over = (won, note) => { S.won = won; S.note = note; show('over', true); };
      if (S.pick === S.secret[1 - me]) { over(me, `${G.nm(me)} guessed ${it}.`); return; }
      S.out[me].push(S.pick);
      if (!G.left(me)) { over(1 - me, `${G.nm(me)} guessed ${it}. Wrong, and out of cards.`); return; }
      pass(`${G.nm(me)} guessed ${it}. Wrong!`);
    },
  };
  app.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !busy && live.contains(b) && !b.disabled) DO[b.dataset.do](b); });
  app.addEventListener('input', (e) => { if (e.target.dataset.p) S.names[e.target.dataset.p] = e.target.value; });
  addEventListener('keydown', (e) => { if (S.at === 'home' && !busy && /^Arrow(Left|Right)$/.test(e.key)) step(e.key === 'ArrowRight' ? 1 : -1); });
  let x0 = null;
  app.addEventListener('pointerdown', (e) => { x0 = S.at === 'home' && !busy ? e.clientX : null; });
  addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 36) step(e.clientX < x0 ? 1 : -1); x0 = null; });
  addEventListener('pointercancel', () => { x0 = null; });

  const ro = new ResizeObserver(() => { if (live && !busy) fit(live); });
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => S);
  const start = (d) => {
    if (d?.at) S = { ...S, ...d };
    if (S.at === 'secret') S.at = 'hand'; // never come back to an open secret
    put();
    ro.observe(app);
    document.fonts?.ready.then(() => fit(live));
  };
  return { G, start: (cat) => { S.cat = Math.max(0, CATEGORIES.findIndex(([n]) => n === cat)); if (hot?.ready) hot.ready(start); else start(hot?.data); } };
};
