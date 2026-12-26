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
  const linkFor = async (uid, own) => [...links].find(([, l]) => l.uid === uid && l.own === own)?.[0] ?? null;
  return {
    person: people.get,
    addPerson: people.insert,
    savePerson: people.update,
    dropPerson: async (uid) => {
      await people.remove(uid);
      for (const [code, l] of links) if (l.uid === uid) links.delete(code);
      reports = reports.filter((r) => links.has(r.code));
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
      return handlePeople(body, { uid, who: 'dev', owner: !!uid?.startsWith('owner'), db: people });
    });
  },
};
