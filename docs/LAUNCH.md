# What's off for the first launch

Friends and the community are built, tested and working, but switched off, to keep the first version simple. The switches are in `src/lib/features.js`.

| Switch | What it hides |
| --- | --- |
| `FRIENDS` | Friends, invites, sending a category by link. Links already sent open the game's Home. |
| `COMMUNITY` | The Community tab, Share with everyone, reports, the owner's To check page. |

With both off, signing in is only at the bottom of Yours. It keeps your categories and nothing else, so nobody is asked for a name or a monster. The rules and privacy pages leave out what's off.

**The server isn't changed.** `people` still answers for friends and the community, and the tables are still there. Older versions of the app that are open somewhere keep working.

**To bring one back:** set it to `true`, update the date on the privacy page, build. People who signed in while it was off have no name yet; the app asks for it the first time they need one. Before the community comes back, also read "The community" in `ONLINE.md` (the check is manual for now).

**On the dev server**, `localStorage['guesswork:all'] = 1` turns both on. `account`, `friends` and `community` in `tests/e2e` do this, so those parts stay tested. `launch.spec.js` tests the game as it ships.

# Before launch

From the audit on December 27, 2026. Tick off as it's done.

**Must, before sharing widely**
- [ ] Play a real online game on the live site with an iPhone and an Android phone. Every automatic test runs in Chrome only; Safari has never been tested.
- [ ] Watch 3 to 5 people who have never seen it play a first game, without helping.
- [ ] Ship the game counter (`game-counts`), so there are numbers from day one.
- [ ] A crash screen with a "start again" button, and a count of crashes. Today a crash leaves an empty page and nobody hears about it.
- [ ] 2-step verification on playguesswork@gmail.com, GitHub, Vercel and Supabase. Email sign-ups off in Supabase.
- [ ] Supabase on the paid plan: the free one pauses after a quiet week and has no backups to download.

**Must, before charging money or showing ads**
- [ ] Vercel's paid plan. The free one is for non-commercial use only.
- [ ] A lawyer on the branded and famous-people categories (Disney & Pixar, Star Wars, Harry Potter, Pokémon, Actors, Musicians, NBA Players…), the name, and children's privacy.
- [ ] Terms of use.
- [ ] Decide whether the code stays public on GitHub. The server functions are deployed from it, so that needs changing first.

**Should**
- [ ] A home screen icon and app name (iPhones show a plain picture today).
- [ ] Help on the first turn: an example question, shown once.
- [ ] Works without signal: one phone needs no internet, but opening the page does.
- [ ] Tidy: "Player 2" wraps in tiny letters on the pass screen; Home hides the cards when the phone is sideways; the winner screen has a big gap for two players.

**Fine as it is**: speed (96/100), accessibility (100/100, no problems on 7 main screens but page landmarks), packages (0 known problems), database access, broken or blocked phone storage, search and link previews.
