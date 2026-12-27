// The deployed account server. The logic is server/people.js, fetched at one fixed commit: see docs/ONLINE.md.
// Supabase's own JWT check is off, because the proof comes from Google's Firebase Authentication and is checked here.
import { createClient } from 'jsr:@supabase/supabase-js@2.121.0';
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0';
import { createRemoteJWKSet, errors, jwtVerify } from 'npm:jose@5.9.6';
import { handlePeople } from 'https://raw.githubusercontent.com/RSample12/category-game/85347665110d643f1b1aa019b37ec1bb6d8a3d03/server/people.js';
import { question, verdict } from 'https://raw.githubusercontent.com/RSample12/category-game/85347665110d643f1b1aa019b37ec1bb6d8a3d03/server/check.js';
import { connectionOf, flood, tooMany } from 'https://raw.githubusercontent.com/RSample12/category-game/85347665110d643f1b1aa019b37ec1bb6d8a3d03/server/limits.js';

const FIREBASE = 'playguesswork';
const OWNER = 'playguesswork@gmail.com'; // sees reports and what the check isn't sure about, once Google says it's them
const google = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const client = () => createClient(Deno.env.get('SUPABASE_URL')!, KEY, { auth: { persistSession: false } });
const table = (name: string) => client().from(name);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization', 'Access-Control-Max-Age': '86400' };
const must = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error;
  return data;
};
const added = ({ error }: { error: { code: string } | null }) => {
  if (error && !['23505', '23503'].includes(error.code)) throw error; // already there, or the person has just been deleted
  return !error;
};

/** Who sent this: { uid, owner }. */
async function whoIs(token: unknown) {
  const nobody = { uid: null, owner: false };
  if (typeof token !== 'string') return nobody;
  try {
    const { payload } = await jwtVerify(token, google, { algorithms: ['RS256'], issuer: `https://securetoken.google.com/${FIREBASE}`, audience: FIREBASE });
    const viaGoogle = (payload.firebase as { sign_in_provider?: string })?.sign_in_provider === 'google.com';
    return { uid: payload.sub || null, owner: viaGoogle && payload.email_verified === true && payload.email === OWNER };
  } catch (e) {
    if (e instanceof errors.JWKSTimeout || !(e instanceof errors.JOSEError)) throw e; // Google's keys didn't load: that's not a "no"
    return nobody;
  }
}

/** A category in the community, as server/pool.js knows it. */
const ROW = 'code, uid, own, v, live, next, state, why, saves, hidden, down';
/** Saved by this many people before it can show under Popular. */
const POPULAR = 3;

const db = {
  person: async (uid: string) => must(await table('people').select('v, data').eq('uid', uid).maybeSingle()),
  addPerson: async (uid: string, data: unknown) => added(await table('people').insert({ uid, data })),
  savePerson: async (uid: string, v: number, data: unknown) =>
    must(await table('people').update({ v: v + 1, data, updated_at: new Date().toISOString() }).eq('uid', uid).eq('v', v).select('v'))!.length === 1,
  dropPerson: async (uid: string) => void must(await table('people').delete().eq('uid', uid)),
  link: async (code: string) => {
    const row = must(await table('links').select('uid, own, down, reports(count)').eq('code', code).maybeSingle());
    return row && { ...row, reports: (row.reports as unknown as { count: number }[])[0]?.count ?? 0 };
  },
  linkFor: async (uid: string, own: string) => must(await table('links').select('code').eq('uid', uid).eq('own', own).maybeSingle())?.code ?? null,
  addLink: async (code: string, uid: string, own: string) => added(await table('links').insert({ code, uid, own })),
  addReport: async (code: string, who: string, reason: string, own: unknown) => void added(await table('reports').insert({ code, who, reason, own })),
  reports: async () => must(await table('reports').select('code, reason, own').order('created_at').limit(500)),
  review: async (code: string, down: boolean) => {
    if (down) must(await table('links').update({ down }).eq('code', code));
    must(await table('reports').delete().eq('code', code));
  },
  invite: async (uid: string) => must(await table('invites').select('code').eq('uid', uid).maybeSingle())?.code ?? null,
  setInvite: async (uid: string, code: string) => added(await table('invites').upsert({ uid, code })),
  inviter: async (code: string) => must(await table('invites').select('uid').eq('code', code).maybeSingle())?.uid ?? null,
  friends: async (uid: string) => {
    const rows = must(await table('friends').select('key, uid:friend, who:people!friends_friend_fkey(name:data->>name, monster:data->monster)').eq('uid', uid).order('created_at'));
    return (rows as unknown as { key: string; uid: string; who: object }[]).map(({ who, ...row }) => ({ ...row, ...who }));
  },
  befriend: async (a: string, b: string) => void must(await table('friends').upsert([{ uid: a, friend: b }, { uid: b, friend: a }], { onConflict: 'uid,friend', ignoreDuplicates: true })),
  unfriend: async (a: string, b: string) => {
    for (const [x, y] of [[a, b], [b, a]]) {
      must(await table('friends').delete().eq('uid', x).eq('friend', y));
      must(await table('sends').delete().eq('uid', x).eq('sender', y));
    }
  },
  blocks: async (uid: string, blocked: string) => !!must(await table('blocks').select('uid').eq('uid', uid).eq('blocked', blocked).maybeSingle()),
  block: async (uid: string, blocked: string, on: boolean) => void must(on ? await table('blocks').upsert({ uid, blocked }) : await table('blocks').delete().eq('uid', uid).eq('blocked', blocked)),
  send: async (uid: string, sender: string, code: string) => void must(await table('sends').upsert({ uid, sender, code, created_at: new Date().toISOString() })),
  gifts: async (uid: string) => must(await table('sends').select('code, from:sender').eq('uid', uid).order('created_at', { ascending: false }).limit(50)),
  got: async (uid: string, code: string) => void must(await table('sends').delete().eq('uid', uid).eq('code', code)),
  poolGet: async (code: string) => must(await table('pool').select(ROW).eq('code', code).maybeSingle()),
  poolFor: async (uid: string, own: string) => must(await table('pool').select(ROW).eq('uid', uid).eq('own', own).maybeSingle()),
  poolOf: async (uid: string) => must(await table('pool').select(ROW).eq('uid', uid).order('created_at')),
  poolAdd: async (row: object) => added(await table('pool').insert(row)),
  poolSet: async (code: string, v: number, changes: { live?: unknown }) => {
    const done = must(await table('pool').update({ ...changes, v: v + 1 }).eq('code', code).eq('v', v).select('live_at'))!;
    if (changes.live && done[0] && !done[0].live_at) must(await table('pool').update({ live_at: new Date().toISOString() }).eq('code', code)); // changing one doesn't make it new again
    return done.length === 1;
  },
  poolDrop: async (code: string) => void must(await table('pool').delete().eq('code', code)),
  poolCopied: async (s: string, c: string) => must(await client().rpc('pool_copied', { s, c })),
  poolList: async ({ sort, q, from, count }: { sort: string; q: string; from: number; count: number }) => {
    let ask = table('pool').select('code, live, saves').not('live', 'is', null).eq('hidden', false).eq('down', false);
    if (q) ask = ask.like('find', `%${q.replace(/[\\%_]/g, '\\$&')}%`);
    else if (sort === 'popular') ask = ask.gte('saves', POPULAR);
    if (q || sort === 'popular') ask = ask.order('saves', { ascending: false });
    return must(await ask.order('live_at', { ascending: false }).order('code').range(from, from + count - 1));
  },
  poolSave: async (c: string, w: string, keep: boolean) => void must(await client().rpc('pool_save', { c, w, keep })),
  poolFlag: async (code: string, who: string, reason: string) => {
    added(await table('pool_reports').insert({ code, who, reason }));
    const { count, error } = await table('pool_reports').select('code', { count: 'exact', head: true }).eq('code', code);
    if (error) throw error;
    return count ?? 0;
  },
  poolUnflag: async (code: string) => void must(await table('pool_reports').delete().eq('code', code)),
  poolChecks: async () => {
    const unsure = must(await table('pool').select(ROW).eq('state', 'checking').eq('down', false).order('created_at').limit(50));
    const flagged = must(await table('pool').select(`${ROW}, pool_reports!inner(reason)`).not('live', 'is', null).order('created_at').limit(50));
    return { unsure, flagged: (flagged as unknown as { pool_reports: { reason: string }[] }[]).map(({ pool_reports, ...row }) => ({ ...row, reasons: pool_reports.map((r) => r.reason) })) };
  },
  stopped: async () => must(await table('people').select('uid, name:data->>name').eq('data->noshare', 'true').limit(200)),
  setting: async (key: string) => must(await table('settings').select('value').eq('key', key).maybeSingle())?.value,
  setSetting: async (key: string, value: unknown) => void must(await table('settings').upsert({ key, value })),
};

/** Reads a category before everyone sees it, through Vercel's AI Gateway. Any trouble throws, and then the owner decides. */
async function check(own: unknown) {
  const apiKey = Deno.env.get('AI_GATEWAY_API_KEY');
  const model = await db.setting('checker'); // which one reads: a row in the settings table
  if (!apiKey || !model) throw new Error('no checker set up');
  const ai = new Anthropic({ apiKey, baseURL: 'https://ai-gateway.vercel.sh', timeout: 12_000, maxRetries: 1 });
  return verdict(await ai.messages.create({ model, ...question(own) }), own);
}

const hit = async (k: string, secs: number) => must(await client().rpc('hit', { k, secs }));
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
    if (text.length > 250_000) return reply({ error: 'bad' }, 413); // 100 full categories fit
    const body = JSON.parse(text);
    if (await tooMany('people', body?.op, who, hit)) return reply({ error: 'slow' });
    return reply(await handlePeople(body, { ...(await whoIs(body?.token)), who, db, check }));
  } catch (e) {
    console.error(e);
    return reply({ error: 'busy' }, 500);
  }
});
