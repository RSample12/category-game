/**
 * Friends: people who opened each other's invite link, and can send each other a category in one tap.
 * Part of server/people.js, which says what `uid` and `db` are. More of `db`, for friends:
 *   invite(uid) -> code | null, setInvite(uid, code) -> bool, inviter(code) -> uid | null,
 *   friends(uid) -> [{ key, uid, name, monster }], befriend(a, b), unfriend(a, b): forgets what was on its way too,
 *   blocks(uid, other) -> bool, block(uid, other, on),
 *   send(to, from, code), gifts(uid) -> [{ code, from }] newest first, got(uid, code)
 * A phone never learns anybody's account number: a friend is a `key` that only works for this one person.
 */
const MOST = 200; // friends each
const fail = (error) => ({ error });
const isCode = (c) => typeof c === 'string' && /^[a-z0-9]{10}$/.test(c);

/** `newCode`, `link` (makes a category's link) and `opened` (what a link shows) are people.js's own. */
export function friendOps({ newCode, link, opened }) {
  const named = async (uid, db) => (await db.person(uid))?.data;
  const mine = async (key, uid, db) => typeof key === 'string' && (await db.friends(uid)).find((f) => f.key === key);

  return {
    /** Everybody, and what they sent that hasn't been looked at. */
    async friends(_, uid, db) {
      if (!(await named(uid, db))) return fail('gone');
      const all = await db.friends(uid);
      const gifts = await Promise.all(
        (await db.gifts(uid)).map(async ({ code, from }) => {
          const friend = all.find((f) => f.uid === from);
          const gift = friend && (await opened({ code }, db)); // gone if it was deleted or taken down since
          return gift && { code, key: friend.key, name: gift.own.name, color: gift.own.color, icon: gift.own.icon, cards: gift.own.cards.length };
        }),
      );
      return { friends: all.map(({ key, name, monster }) => ({ key, name, monster })), gifts: gifts.filter(Boolean) };
    },
    /** Your own invite link. `fresh` swaps it, and the old one stops. */
    async invite({ fresh }, uid, db) {
      const me = await named(uid, db);
      if (!me) return fail('gone');
      if (!me.name) return fail('bad');
      for (let i = 0; i < 5; i += 1) {
        const now = await db.invite(uid);
        if (now && fresh !== true) return { code: now };
        const code = newCode();
        if (await db.setInvite(uid, code)) return { code };
      }
      return fail('busy');
    },
    async befriend({ code }, uid, db) {
      const me = await named(uid, db);
      if (!me) return fail('gone');
      if (!me.name) return fail('bad');
      const them = isCode(code) && (await db.inviter(code));
      if (!them || (await db.blocks(them, uid))) return fail('over'); // blocked people aren't told
      if (them === uid) return fail('self');
      const all = await db.friends(uid);
      if (!all.some((f) => f.uid === them)) {
        if (all.length >= MOST || (await db.friends(them)).length >= MOST) return fail('full');
        await db.block(uid, them, false); // opening their invite is how to undo a block
        await db.befriend(uid, them);
      }
      return { friended: true };
    },
    async unfriend({ key, block }, uid, db) {
      const friend = await mine(key, uid, db);
      if (friend) {
        if (block === true) await db.block(uid, friend.uid, true);
        await db.unfriend(uid, friend.uid);
      }
      return this.friends(null, uid, db);
    },
    async send({ id, key }, uid, db) {
      const friend = await mine(key, uid, db);
      if (!friend) return (await named(uid, db)) ? fail('over') : fail('gone');
      const made = await link({ id }, uid, db);
      if (made.error) return made;
      await db.send(friend.uid, uid, made.code);
      return { sent: true };
    },
    /** Looked at, whatever they made of it. */
    async got({ code }, uid, db) {
      if (isCode(code)) await db.got(uid, code);
      return { got: true };
    },
  };
}

/** Who an invite is from. Anyone with the link can see this, signed in or not. */
export async function meet({ code }, db) {
  const them = isCode(code) && (await db.inviter(code));
  const person = them && (await db.person(them));
  return person ? { by: { name: person.data.name, monster: person.data.monster } } : fail('over');
}
