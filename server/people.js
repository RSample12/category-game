/**
 * Accounts. Nobody needs one to play: signing in with Google keeps your categories off the phone and
 * gives them a link to send. Runs on the server. Nothing here knows about Supabase or Google:
 *   uid   who is asking, proven by whoever calls this (see supabase/functions/people), or null
 *   who   stands for the connection asking (server/limits.js)
 *   owner whether it's us: only the owner sees reports and takes links down
 *   db    person(uid) -> { v, data } | null, addPerson(uid, data) -> bool, savePerson(uid, v, data) -> bool,
 *         dropPerson(uid) (their links go too), link(code) -> { uid, own, down, reports: how many } | null, linkFor(uid, own) -> code | null,
 *         addLink(code, uid, own) -> bool, addReport(code, who, reason, own), reports() -> [{ code, reason, own }] oldest first,
 *         review(code, down): forgets a link's reports, and takes it down if `down`
 *         and more for friends (see friends.js)
 * A person is { name, monster, keep }. No email and no real name: those stay with Google's sign-in.
 */
import { EMPTY, cleanKeep, merge } from '../src/data/keep.js';
import { MAX_PERSON, isPlayable, tidy } from '../src/data/own.js';
import { friendOps, meet } from './friends.js';

const LETTERS = 'bcdfghjkmnpqrstvwxz23456789'; // no vowels, so a link never spells anything
const fail = (error) => ({ error });
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((n) => LETTERS[n % LETTERS.length]).join('');
/** Why somebody can report a category. The words are in components/Report.jsx. */
const REASONS = ['mean', 'adult', 'private', 'other'];
/** This many different people, and a link stops until the owner has looked. */
const ENOUGH = 3;
const stopped = (link) => link.down || link.reports >= ENOUGH;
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
      const link = await db.link(code);
      if (link && stopped(link)) return fail('down');
      if (link || (await db.addLink(code, uid, id))) {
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

/** What a link opens, or null. */
async function opened({ code }, db) {
  const link = typeof code === 'string' && /^[a-z0-9]{10}$/.test(code) ? await db.link(code) : null;
  const person = link && !stopped(link) && (await db.person(link.uid));
  const own = person && person.data.keep.made.find((c) => c.id === link.own);
  return own && isPlayable(own) ? { own: { ...own, from: person.data.name }, by: about(person.data) } : null;
}

Object.assign(OPS, friendOps({ newCode, link: OPS.link, opened }));

/** For the owner only. */
const OWNER = {
  /** Every reported link, with the category as it was when somebody reported it. */
  async reports(_, db) {
    const links = new Map();
    for (const { code, reason, own } of await db.reports()) {
      const seen = links.get(code) ?? { code, reasons: [] };
      links.set(code, { ...seen, own, reasons: [...seen.reasons, reason] });
    }
    return { reports: [...links.values()] };
  },
  async review({ code, down }, db) {
    await db.review(String(code), down === true);
    return OWNER.reports(null, db);
  },
};

export async function handlePeople(body, { uid, who, owner = false, db }) {
  if (!body || typeof body !== 'object') return fail('bad');
  if (body.op === 'open') return (await opened(body, db)) ?? fail('gone');
  if (body.op === 'meet') return meet(body, db);
  if (body.op === 'report') {
    const gift = REASONS.includes(body.reason) && (await opened(body, db));
    if (!gift) return fail('gone');
    await db.addReport(body.code, who, body.reason, gift.own);
    return { reported: true };
  }
  if (Object.hasOwn(OWNER, body.op)) return uid && owner ? OWNER[body.op](body, db) : fail('bad');
  if (!Object.hasOwn(OPS, body.op)) return fail('bad');
  if (!uid) return fail('who');
  const answer = await OPS[body.op](body, uid, db);
  if (owner && answer.me) answer.me.reports = (await OWNER.reports(null, db)).reports.length;
  return answer;
}
