/**
 * The community: categories people shared with everyone. Part of server/people.js, which says what
 * `uid`, `who` and `db` are. Nothing is seen by others until it passed the check (check.js) or the
 * owner said yes, and what they see is a copy from that moment: changes have to pass again.
 * `check(own)` asks the computer: { verdict: 'fine' | 'no' | 'unsure', why, card, note }. If it fails, the owner decides.
 *
 * A row is { code, uid, own: the category's id, v, live: what everyone sees | null, next: what is being
 * checked or was refused | null, state: 'checking' | 'no' | null (about `next`), why, saves, hidden, down }.
 * More of `db`:
 *   poolGet(code), poolFor(uid, own) -> row | null, poolOf(uid) -> rows,
 *   poolAdd(row) -> bool, poolSet(code, v, changes) -> bool: false if somebody got in first, poolDrop(code),
 *   poolCopied(same, code) -> bool: somebody else's live one has the same cards,
 *   poolList({ sort, q, from, count }) -> live rows that may be seen,
 *   poolSave(code, who, on), poolFlag(code, who, reason) -> how many flags it has now, poolUnflag(code),
 *   poolChecks() -> { unsure: rows, flagged: rows with `reasons` } oldest first,
 *   stopped() -> [{ uid, name }], setting(key) -> value | undefined, setSetting(key, value)
 */
import { isPlayable, mark } from '../src/data/own.js';
import { plainRules, same } from './check.js';

const PAGE = 40;
/** Flags from this many different people hide it until the owner has looked. */
const ENOUGH = 3;
/** How many each person can have waiting to be checked. */
const WAITING = 3;
/** This many taken down, or hidden by flags, and somebody can't share anymore. */
const STRIKES = 2;
const fail = (error) => ({ error });
const isCode = (c) => typeof c === 'string' && /^[a-z0-9]{10}$/.test(c);
const seen = (row) => row && row.live && !row.hidden && !row.down;
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const live = (next) => ({ live: next, next: null, state: null, why: null, find: plain([next.name, ...next.cards].join('\n')), same: same(next) });
const show = ({ code, live: own, saves }) => ({ code, saves, own: { ...own, pool: code } });

/** What the maker may know about one of theirs. */
const status = (row) => ({
  id: row.own,
  state: row.down ? 'down' : row.hidden ? 'hidden' : row.live ? 'live' : row.state,
  next: row.live && !row.down && !row.hidden ? row.state : null, // a change on its way, while the old one stays up
  why: row.state === 'no' ? { why: row.why.why, card: row.why.card } : null,
  saves: row.saves,
  mark: row.next || row.live ? mark(row.next ?? row.live) : '',
});
const isOpen = async (db) => (await db.setting('sharing')) !== false;

export function poolOps({ newCode, check }) {
  return {
    /** How everything you shared is doing. */
    async shares(_, uid, db) {
      return (await db.person(uid)) ? { open: await isOpen(db), shares: (await db.poolOf(uid)).map(status) } : fail('gone');
    },
    async share({ id }, uid, db) {
      const person = (await db.person(uid))?.data;
      if (!person) return fail('gone');
      const own = person.keep.made.find((c) => c.id === id);
      if (!person.name || !own || own.from || !own.name || !isPlayable(own)) return fail('bad');
      if (!(await isOpen(db))) return fail('closed');
      const all = await db.poolOf(uid);
      let row = all.find((r) => r.own === id);
      if (person.noshare || all.filter((r) => r.down || r.hidden).length >= STRIKES) return fail('stopped');
      if (row?.down || row?.hidden) return fail('down');
      const next = { ...own, from: person.name };
      if (row && mark(row.next ?? row.live) === mark(next)) return { share: status(row) }; // nothing new to check
      if (all.filter((r) => r !== row && r.state === 'checking').length >= WAITING) return fail('full');

      const save = async (changes) => {
        if (!(await db.poolSet(row.code, row.v, changes))) return false;
        row = { ...row, ...changes, v: row.v + 1 };
        return true;
      };
      const answer = async (ok) => (ok ? { share: status(row) } : fail('busy'));
      const broken = plainRules(next) ?? ((await db.poolCopied(same(next), row?.code ?? '')) ? { why: 'copy', card: '' } : null);
      const first = { next, state: broken ? 'no' : 'checking', why: broken };
      if (row) {
        if (!(await save(first))) return fail('busy');
      } else {
        row = { code: newCode(), uid, own: id, v: 1, live: null, saves: 0, hidden: false, down: false, ...first };
        if (!(await db.poolAdd(row))) return fail('busy');
      }
      if (broken) return answer(true);
      let said;
      try {
        said = await check(next);
      } catch (e) {
        console.error(e);
        said = { verdict: 'unsure', why: 'other', card: '', note: 'The checker didn’t answer.' };
      }
      const { verdict, ...why } = said;
      if (verdict === 'fine') return answer(await save(live(next)));
      return answer(await save({ state: verdict === 'no' ? 'no' : 'checking', why }));
    },
    async unshare({ id }, uid, db) {
      await withdraw(id, uid, db);
      return this.shares(null, uid, db);
    },
  };
}

/** Out of the community. One the owner has to look at, or took down, stays on record: nobody sees it anyway. */
export async function withdraw(id, uid, db) {
  const row = await db.poolFor(uid, id);
  if (row && !row.down && !row.hidden) await db.poolDrop(row.code);
}

/** For anyone, signed in or not. */
export const POOL_OPEN = {
  async community({ sort, q, from }, { db }) {
    const at = Number.isSafeInteger(from) && from > 0 ? from : 0;
    const rows = await db.poolList({ sort: sort === 'new' ? 'new' : 'popular', q: typeof q === 'string' ? plain(q).slice(0, 24) : '', from: at, count: PAGE + 1 });
    return { list: rows.slice(0, PAGE).map(show), more: rows.length > PAGE };
  },
  async save({ code, on }, { db, who }) {
    const row = isCode(code) && (await db.poolGet(code));
    if (seen(row) || (row && on !== true)) await db.poolSave(code, who, on === true);
    return { saved: true };
  },
  async flag({ code, reason }, { db, who, reasons }) {
    const row = isCode(code) && reasons.includes(reason) && (await db.poolGet(code));
    if (!seen(row)) return fail('gone');
    if ((await db.poolFlag(code, who, reason)) >= ENOUGH) await db.poolSet(code, row.v, { hidden: true });
    return { reported: true };
  },
};

/** For the owner only. Every one of these answers with everything that is left to check. */
export const POOL_OWNER = {
  async checks(_, db) {
    const { unsure, flagged } = await db.poolChecks();
    return {
      open: await isOpen(db),
      unsure: unsure.map(({ code, v, next, why }) => ({ code, v, own: next, why })),
      flagged: flagged.map(({ code, v, live: own, reasons, hidden }) => ({ code, v, own, reasons, hidden })),
      stopped: await db.stopped(),
    };
  },
  async sharing({ open }, db) {
    await db.setSetting('sharing', open === true);
    return this.checks(null, db);
  },
  /** `v` says which version the owner was looking at: if it changed since, they get to see the new one. */
  async judge({ code, v, what }, db, setNoshare) {
    const row = isCode(code) && (await db.poolGet(code));
    if (row && row.v === v) {
      if (what === 'yes' && row.next) await db.poolSet(code, v, live(row.next));
      if (what === 'no' && row.next) await db.poolSet(code, v, { state: 'no', why: { why: row.why?.why ?? 'other', card: row.why?.card ?? '' } });
      if (what === 'keep') {
        await db.poolUnflag(code);
        await db.poolSet(code, v, { hidden: false });
      }
      if (what === 'down' || what === 'stop') {
        await db.poolUnflag(code);
        await db.poolSet(code, v, { live: null, next: null, state: null, why: null, find: '', same: '', hidden: false, down: true });
        const strikes = (await db.poolOf(row.uid)).filter((r) => r.down).length;
        if (what === 'stop' || strikes >= STRIKES) await setNoshare(row.uid, true);
      }
    }
    return this.checks(null, db);
  },
  /** Somebody who was stopped may share again. */
  async forgive({ uid }, db, setNoshare) {
    if (typeof uid === 'string') await setNoshare(uid, false);
    return this.checks(null, db);
  },
};
