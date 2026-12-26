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
  const linkFor = async (uid, own) => [...links].find(([, l]) => l.uid === uid && l.own === own)?.[0] ?? null;
  return {
    person: people.get,
    addPerson: people.insert,
    savePerson: people.update,
    dropPerson: async (uid) => {
      await people.remove(uid);
      for (const [code, l] of links) if (l.uid === uid) links.delete(code);
    },
    link: async (code) => links.get(code) ?? null,
    linkFor,
    addLink: async (code, uid, own) => !links.has(code) && !(await linkFor(uid, own)) && !!links.set(code, { uid, own }),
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
    serve('/__people', (body) => handlePeople(body, { uid: body?.token?.match(/^dev:(\w+)$/)?.[1] ?? null, db: people }));
  },
};
