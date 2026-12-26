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

/** Vite: answers /__rooms the way the real server would. */
export const devRooms = {
  name: 'dev-rooms',
  apply: 'serve',
  configureServer(server) {
    const db = memoryDb();
    server.middlewares.use('/__rooms', async (req, res) => {
      let text = '';
      for await (const chunk of req) text += chunk;
      const answer = await handle(JSON.parse(text || 'null'), { db, notify: async () => {} });
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(answer));
    });
  },
};
