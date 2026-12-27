import { handlePeople } from './people.js';
import { handle } from './rooms.js';

/** Rooms kept in memory, for the dev server and the tests. Production uses supabase/functions/rooms. */
export function memoryDb() {
  const rows = new Map();
  const copy = (x) => JSON.parse(JSON.stringify(x));
  return {
    get: async (code) => (rows.has(code) ? copy(rows.get(code)) : null),
    insert: async (code, data) => !rows.has(code) && !!rows.set(code, copy({ v: 1, data })),
    update: async (code, v, data) => rows.get(code)?.v === v && !!rows.set(code, copy({ v: v + 1, data })),
    remove: async (code) => rows.delete(code),
    all: async () => [...rows].map(([key, row]) => ({ key, ...copy(row) })),
  };
}

/** Accounts kept in memory, the same way. Production uses supabase/functions/people. */
export function memoryPeople() {
  const people = memoryDb();
  const links = new Map();
  let reports = [];
  const invites = new Map();
  let pairs = []; // { uid, friend, key }
  let blocks = [];
  let sends = []; // { uid, sender, code }
  const pool = new Map();
  let saves = []; // { code, who }
  let flags = []; // { code, who, reason }
  const settings = new Map();
  const rows = () => [...pool.values()].map((r) => JSON.parse(JSON.stringify(r)));
  const drop = (code) => {
    pool.delete(code);
    saves = saves.filter((x) => x.code !== code);
    flags = flags.filter((x) => x.code !== code);
  };
  const linkFor = async (uid, own) => [...links].find(([, l]) => l.uid === uid && l.own === own)?.[0] ?? null;
  return {
    person: people.get,
    addPerson: people.insert,
    savePerson: people.update,
    dropPerson: async (uid) => {
      await people.remove(uid);
      for (const [code, l] of links) if (l.uid === uid) links.delete(code);
      reports = reports.filter((r) => links.has(r.code));
      for (const r of rows()) if (r.uid === uid) drop(r.code);
      invites.delete(uid);
      pairs = pairs.filter((x) => x.uid !== uid && x.friend !== uid);
      blocks = blocks.filter((x) => x.uid !== uid && x.other !== uid);
      sends = sends.filter((x) => x.uid !== uid && x.sender !== uid);
    },
    invite: async (uid) => invites.get(uid) ?? null,
    setInvite: async (uid, code) => ![...invites.values()].includes(code) && !!invites.set(uid, code),
    inviter: async (code) => [...invites].find(([, c]) => c === code)?.[0] ?? null,
    friends: async (uid) =>
      Promise.all(pairs.filter((x) => x.uid === uid).map(async ({ key, friend }) => {
        const { name, monster } = (await people.get(friend)).data;
        return { key, uid: friend, name, monster };
      })),
    befriend: async (a, b) => {
      for (const [uid, friend] of [[a, b], [b, a]]) if (!pairs.some((x) => x.uid === uid && x.friend === friend)) pairs.push({ uid, friend, key: crypto.randomUUID() });
    },
    unfriend: async (a, b) => {
      pairs = pairs.filter((x) => !(x.uid === a && x.friend === b) && !(x.uid === b && x.friend === a));
      sends = sends.filter((x) => !(x.uid === a && x.sender === b) && !(x.uid === b && x.sender === a));
    },
    blocks: async (uid, other) => blocks.some((x) => x.uid === uid && x.other === other),
    block: async (uid, other, on) => {
      blocks = blocks.filter((x) => !(x.uid === uid && x.other === other));
      if (on) blocks.push({ uid, other });
    },
    send: async (uid, sender, code) => {
      sends = [{ uid, sender, code }, ...sends.filter((x) => !(x.uid === uid && x.code === code))];
    },
    gifts: async (uid) => sends.filter((x) => x.uid === uid).map((x) => ({ code: x.code, from: x.sender })),
    got: async (uid, code) => {
      sends = sends.filter((x) => !(x.uid === uid && x.code === code));
    },
    poolGet: async (code) => rows().find((r) => r.code === code) ?? null,
    poolFor: async (uid, own) => rows().find((r) => r.uid === uid && r.own === own) ?? null,
    poolOf: async (uid) => rows().filter((r) => r.uid === uid),
    poolAdd: async (row) => !rows().some((r) => r.uid === row.uid && r.own === row.own) && !!pool.set(row.code, { find: '', same: '', ...row }),
    poolSet: async (code, v, changes) => pool.get(code)?.v === v && !!pool.set(code, { ...pool.get(code), ...changes, v: v + 1, at: pool.get(code).at ?? (changes.live && Date.now()) }),
    poolDrop: async (code) => drop(code),
    poolCopied: async (same, code) => rows().some((r) => r.live && r.same === same && r.code !== code),
    poolList: async ({ sort, q, from, count }) =>
      rows()
        .filter((r) => r.live && !r.hidden && !r.down && (q ? r.find.includes(q) : sort === 'new' || r.saves >= POPULAR))
        .sort((a, b) => (sort === 'popular' || q ? b.saves - a.saves : 0) || b.at - a.at)
        .slice(from, from + count),
    poolSave: async (code, who, on) => {
      saves = saves.filter((x) => !(x.code === code && x.who === who));
      if (on) saves.push({ code, who });
      if (pool.has(code)) pool.get(code).saves = saves.filter((x) => x.code === code).length;
    },
    poolFlag: async (code, who, reason) => {
      if (!flags.some((x) => x.code === code && x.who === who)) flags.push({ code, who, reason });
      return flags.filter((x) => x.code === code).length;
    },
    poolUnflag: async (code) => {
      flags = flags.filter((x) => x.code !== code);
    },
    poolChecks: async () => ({
      unsure: rows().filter((r) => r.state === 'checking' && !r.down),
      flagged: rows().map((r) => ({ ...r, reasons: flags.filter((x) => x.code === r.code).map((x) => x.reason) })).filter((r) => r.live && r.reasons.length),
    }),
    stopped: async () => (await people.all()).filter((p) => p.data.noshare).map((p) => ({ uid: p.key, name: p.data.name })),
    setting: async (key) => settings.get(key),
    setSetting: async (key, value) => void settings.set(key, value),
    link: async (code) => (links.has(code) ? { ...links.get(code), reports: reports.filter((r) => r.code === code).length } : null),
    linkFor,
    addLink: async (code, uid, own) => !links.has(code) && !(await linkFor(uid, own)) && !!links.set(code, { uid, own, down: false }),
    addReport: async (code, who, reason, own) => {
      if (!reports.some((r) => r.code === code && r.who === who)) reports.push({ code, who, reason, own });
    },
    reports: async () => reports,
    review: async (code, down) => {
      reports = reports.filter((r) => r.code !== code);
      if (down && links.has(code)) links.get(code).down = true;
    },
  };
}

/** Saved by this many people before it can show under Popular. The real one is in supabase/functions/people. */
const POPULAR = 3;
/** Stands in for the computer that reads what people share: a card says what it should think. */
export const devCheck = async ({ cards }) => {
  const card = cards.find((c) => /^(Not ok|Unsure|Broken)/.test(c));
  if (card?.startsWith('Broken')) throw new Error('no checker');
  return { verdict: !card ? 'fine' : card.startsWith('Not ok') ? 'no' : 'unsure', why: card ? 'private' : 'other', card: card ?? '', note: card ? 'Could be somebody they know.' : '' };
};

/** Vite: answers /__rooms and /__people the way the real servers would. */
export const devRooms = {
  name: 'dev-rooms',
  apply: 'serve',
  configureServer(server) {
    const db = memoryDb();
    const people = memoryPeople();
    const serve = (path, answer) =>
      server.middlewares.use(path, async (req, res) => {
        let text = '';
        for await (const chunk of req) text += chunk;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(await answer(JSON.parse(text || 'null'))));
      });
    serve('/__rooms', (body) => handle(body, { db, notify: async () => {} }));
    // No limits here: the tests are one very busy connection. The owner is anybody signed in as "owner…".
    serve('/__people', (body) => {
      const uid = body?.token?.match(/^dev:(\w+)$/)?.[1] ?? null;
      return handlePeople(body, { uid, who: 'dev', owner: !!uid?.startsWith('owner'), db: people, check: devCheck });
    });
  },
};
