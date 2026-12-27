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
