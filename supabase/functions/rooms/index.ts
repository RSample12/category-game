// The deployed room server. The logic is server/rooms.js, fetched at one fixed commit: see docs/ONLINE.md.
// Players have no accounts, so there is no JWT to check: each request proves its seat with the room's own token.
import { createClient } from 'jsr:@supabase/supabase-js@2.121.0';
import { handle } from 'https://raw.githubusercontent.com/RSample12/category-game/3cc9a07032f64de3014a95c9879223bdf030e55d/server/rooms.js';
import { connectionOf, flood, tooMany } from 'https://raw.githubusercontent.com/RSample12/category-game/3cc9a07032f64de3014a95c9879223bdf030e55d/server/limits.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });
const rooms = () => client().from('rooms');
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

const hit = async (k: string, secs: number) => must(await client().rpc('hit', { k, secs }));

/** Says only that the room changed. If it doesn't arrive, phones find out by asking. */
const notify = async (id: string) => {
  await fetch(`${URL_}/realtime/v1/api/broadcast`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ messages: [{ topic: `room-${id}`, event: 'changed', payload: {}, private: false }] }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
};

/** The address the network saw, not one the phone claims. */
const address = (req: Request) => req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'bad' }, 405);
  try {
    const who = await connectionOf(address(req), KEY);
    if (flood(who)) return reply({ error: 'slow' });
    const text = await req.text();
    if (text.length > 4000) return reply({ error: 'bad' }, 413);
    const body = JSON.parse(text);
    if (await tooMany('rooms', body?.op, who, hit)) return reply({ error: 'slow' });
    return reply(await handle(body, { db, notify }));
  } catch (e) {
    console.error(e);
    return reply({ error: 'busy' }, 500);
  }
});
