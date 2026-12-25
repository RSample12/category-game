# Tools

Checked 25 December 2026.

| Tool | Status | Notes |
| --- | --- | --- |
| frontend-design plugin | Works | Loaded as a skill |
| Subframe connector | Works | Connected. Project: Guesswork, https://app.subframe.com/cad017861dbd |
| Vercel connector | Works | Project `category-game`, free Hobby plan |
| Game UI Design plugin | Skipped by the owner | Do not suggest it again. Subframe and the frontend-design skill cover this |
| `game-ui-design` (omer-metin) and `game-ui-frontend` (OpenAI) skills | Reviewed, not added | Built for controller, TV and 3D games, not a pass-the-phone card game |
| Icons8 plugin | Not installed | In the plugin directory, by Icons8. See the license note below |
| GitHub | Works | Push and pull requests |

Vercel's Hobby plan is for non-commercial use. Check its terms and expect to upgrade before selling the game.

## Add a missing plugin

1. In the Claude app, open **Customize**, then **Plugins**, and browse the directory.
2. Search for `Icons8` and open it.
3. Ask Claude to read its skill files before you rely on it. Both are community plugins that Claude has not reviewed yet.
4. Tap **Add**, then start a new session. Plugins load when a session starts.

**Icons8 license:** free use needs a visible link to Icons8 and is limited to small PNGs. Paid plans drop the link. Do not add Icons8 art until the owner chooses one of those. See https://icons8.com/license.

## Sites this environment can reach

Works: GitHub, npm, PyPI, `fonts.googleapis.com`, `fonts.gstatic.com`.
Blocked: `kenney.nl`, `fonts.google.com`, `icons8.com`, `api.dicebear.com`, `api.iconify.design`, `game-icons.net`, `lottiefiles.com`, `freesound.org`, `opengameart.org`.

Nothing in the current library needs the blocked sites. To browse them from a session, open the cloud environment menu in the title bar, choose **Edit**, and add these under **Allowed domains**:

```
kenney.nl
fonts.google.com
icons8.com
```

## Other skills and agents already available

Useful here: `design-skills:ux-writing`, `design-skills:interaction-design`, `design:accessibility-review`, `Subframe:motion`, `Vercel:optimize-performance`, and the `fairmind-design` accessibility agents. The `fairmind-design` Figma tools and the `ui-color-palette` service do not connect from this environment.

## Browser testing

Chromium is preinstalled and works with `@playwright/test` **1.63.0**. Keep that exact version: another one will look for a browser that is not there. No setup script is needed.
