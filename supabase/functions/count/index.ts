// Counts games for the owner: a number per day and kind of game. The rules are server/counts.js, fetched at one
// fixed commit: see docs/ONLINE.md. Nothing about the phone that asks is saved.
import { createClient } from 'jsr:@supabase/supabase-js@2.121.0';
import { isTest, lineFor } from 'https://raw.githubusercontent.com/RSample12/category-game/703a06b30bba710089acf274e7684f9c9718781f/server/counts.js';
import { connectionOf, flood } from 'https://raw.githubusercontent.com/RSample12/category-game/703a06b30bba710089acf274e7684f9c9718781f/server/limits.js';

const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const client = createClient(Deno.env.get('SUPABASE_URL')!, KEY, { auth: { persistSession: false } });
const MOST = 60; // a minute, for one connection. Kept in memory only
const address = (req: Request) => req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
const done = (status = 204) => new Response(null, { status, headers: { 'Access-Control-Allow-Origin': '*' } });
const read = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return done(405);
  try {
    if (flood(await connectionOf(address(req), KEY), Date.now(), MOST)) return done(429);
    const text = await req.text();
    const line = text.length < 500 ? lineFor(read(text)) : null;
    if (!line) return done(400);
    const { error } = await client.rpc('count_game', { ...line, test: isTest(req.headers.get('origin')) });
    if (error) throw error;
    return done();
  } catch (e) {
    console.error(e);
    return done(500);
  }
});
