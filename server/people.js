/**
 * Accounts. Nobody needs one to play: signing in with Google keeps your categories off the phone and
 * gives them a link to send. Runs on the server. Nothing here knows about Supabase or Google:
 *   uid   who is asking, proven by whoever calls this (see supabase/functions/people), or null
 *   db    person(uid) -> { v, data } | null, addPerson(uid, data) -> bool, savePerson(uid, v, data) -> bool,
 *         dropPerson(uid) (their links go too), link(code) -> { uid, own } | null, linkFor(uid, own) -> code | null,
 *         addLink(code, uid, own) -> bool
 * A person is { name, monster, keep }. No email and no real name: those stay with Google's sign-in.
 */
import { EMPTY, cleanKeep, merge } from '../src/data/keep.js';
import { MAX_PERSON, isPlayable, tidy } from '../src/data/own.js';

const LETTERS = 'bcdfghjkmnpqrstvwxz23456789'; // no vowels, so a link never spells anything
const fail = (error) => ({ error });
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((n) => LETTERS[n % LETTERS.length]).join('');
const about = ({ name, monster }) => ({ name, monster });

/** Changes a person, trying again when their other phone got in first. */
async function change(db, uid, fn) {
  for (let i = 0; i < 5; i += 1) {
    const row = await db.person(uid);
    if (!row) return null;
    const next = fn(row.data);
    if (JSON.stringify(next) === JSON.stringify(row.data) || (await db.savePerson(uid, row.v, next))) return next;
  }
  throw new Error('busy');
}

const OPS = {
  /** Right after signing in: the only thing that starts an account, so a deleted one can't come back by itself. */
  async hello({ keep }, uid, db) {
    await db.addPerson(uid, { name: '', monster: 0, keep: EMPTY });
    return OPS.sync({ keep }, uid, db);
  },
  /** The phone sends what it has and gets back everything, from every phone. */
  async sync({ keep }, uid, db) {
    const mine = cleanKeep(keep);
    const p = await change(db, uid, (data) => ({ ...data, keep: cleanKeep(merge(data.keep, mine)) }));
    return p ? { me: about(p), keep: p.keep } : fail('gone');
  },
  async name({ name, monster }, uid, db) {
    const next = typeof name === 'string' ? tidy(name).slice(0, MAX_PERSON).trim() : '';
    if (!next) return fail('bad');
    const p = await change(db, uid, (data) => ({ ...data, name: next, monster: [0, 1, 2, 3].includes(monster) ? monster : 0 }));
    return p ? { me: about(p) } : fail('gone');
  },
  /** A link to one of your categories. The same one every time, and it always shows the newest cards. */
  async link({ id }, uid, db) {
    const row = await db.person(uid);
    if (!row) return fail('gone');
    const own = row.data.keep.made.find((c) => c.id === id);
    if (!row.data.name || !own || own.from || !isPlayable(own)) return fail('bad');
    for (let i = 0; i < 5; i += 1) {
      const code = (await db.linkFor(uid, id)) ?? newCode();
      if ((await db.link(code)) || (await db.addLink(code, uid, id))) {
        if ((await db.linkFor(uid, id)) === code) return { code };
      }
    }
    return fail('busy');
  },
  async forget(_, uid, db) {
    await db.dropPerson(uid);
    return { forgotten: true };
  },
};

export async function handlePeople(body, { uid, db }) {
  if (!body || typeof body !== 'object') return fail('bad');
  if (body.op === 'open') {
    const link = typeof body.code === 'string' && /^[a-z0-9]{10}$/.test(body.code) ? await db.link(body.code) : null;
    const person = link && (await db.person(link.uid));
    const own = person?.data.keep.made.find((c) => c.id === link.own);
    return own && isPlayable(own) ? { own: { ...own, from: person.data.name }, by: about(person.data) } : fail('gone');
  }
  if (!Object.hasOwn(OPS, body.op)) return fail('bad');
  if (!uid) return fail('who');
  return OPS[body.op](body, uid, db);
}
