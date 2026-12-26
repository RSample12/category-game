// The deployed account server. The logic is server/people.js, fetched at one fixed commit: see docs/ONLINE.md.
// Supabase's own JWT check is off, because the proof comes from Google's Firebase Authentication and is checked here.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { createRemoteJWKSet, errors, jwtVerify } from 'npm:jose@5.9.6';
import { handlePeople } from 'https://raw.githubusercontent.com/RSample12/category-game/5785f47d055906f1faa2e5b1088bae9b7e981a09/server/people.js';

const FIREBASE = 'playguesswork';
const google = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const table = (name: string) => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } }).from(name);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Max-Age': '86400' };
const must = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data;
};
const added = ({ error }: { error: { code: string } | null }) => {
  if (error && !['23505', '23503'].includes(error.code)) throw error; // already there, or the person has just been deleted
  return !error;
};

/** Who sent this, or null. */
async function whoIs(token: unknown) {
  if (typeof token !== 'string') return null;
  try {
    const { payload } = await jwtVerify(token, google, { algorithms: ['RS256'], issuer: `https://securetoken.google.com/${FIREBASE}`, audience: FIREBASE });
    return payload.sub || null;
  } catch (e) {
    if (e instanceof errors.JWKSTimeout || !(e instanceof errors.JOSEError)) throw e; // Google's keys didn't load: that's not a "no"
    return null;
  }
}

const db = {
  person: async (uid: string) => must(await table('people').select('v, data').eq('uid', uid).maybeSingle()),
  addPerson: async (uid: string, data: unknown) => added(await table('people').insert({ uid, data })),
  savePerson: async (uid: string, v: number, data: unknown) =>
    must(await table('people').update({ v: v + 1, data, updated_at: new Date().toISOString() }).eq('uid', uid).eq('v', v).select('v'))!.length === 1,
  dropPerson: async (uid: string) => void must(await table('people').delete().eq('uid', uid)),
  link: async (code: string) => must(await table('links').select('uid, own').eq('code', code).maybeSingle()),
  linkFor: async (uid: string, own: string) => must(await table('links').select('code').eq('uid', uid).eq('own', own).maybeSingle())?.code ?? null,
  addLink: async (code: string, uid: string, own: string) => added(await table('links').insert({ code, uid, own })),
};

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'bad' }, 405);
  try {
    const text = await req.text();
    if (text.length > 250_000) return reply({ error: 'bad' }, 413); // 100 full categories fit
    const body = JSON.parse(text);
    return reply(await handlePeople(body, { uid: await whoIs(body?.token), db }));
  } catch (e) {
    console.error(e);
    return reply({ error: 'busy' }, 500);
  }
});
