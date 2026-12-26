// The deployed room server. The logic is server/rooms.js, fetched at one fixed commit: see docs/ONLINE.md.
// Players have no accounts, so there is no JWT to check: each request proves its seat with the room's own token.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { handle } from 'https://raw.githubusercontent.com/RSample12/category-game/7473016825bbe4d91147492d7af8810ed8ebc8d4/server/rooms.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rooms = () => createClient(URL_, KEY, { auth: { persistSession: false } }).from('rooms');
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Max-Age': '86400' };
const must = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data;
};

const db = {
  get: async (code: string) => must(await rooms().select('v, data').eq('code', code).maybeSingle()),
  insert: async (code: string, data: unknown) => {
    const { error } = await rooms().insert({ code, data });
    if (error && error.code !== '23505') throw error; // 23505: that code is taken
    return !error;
  },
  update: async (code: string, v: number, data: unknown) =>
    must(await rooms().update({ v: v + 1, data, updated_at: new Date().toISOString() }).eq('code', code).eq('v', v).select('v'))!.length === 1,
  remove: async (code: string) => void must(await rooms().delete().eq('code', code)),
};

/** Says only that the room changed. If it doesn't arrive, phones find out by asking. */
const notify = async (id: string) => {
  await fetch(`${URL_}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ messages: [{ topic: `room-${id}`, event: 'changed', payload: {}, private: false }] }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'bad' }, 405);
  try {
    const text = await req.text();
    if (text.length > 4000) return reply({ error: 'bad' }, 413);
    return reply(await handle(JSON.parse(text), { db, notify }));
  } catch (e) {
    console.error(e);
    return reply({ error: 'busy' }, 500);
  }
});
