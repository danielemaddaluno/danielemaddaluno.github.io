# CLAUDE.md

Portfolio of Daniele Maddaluno, published by GitHub Pages at <https://madx.it> (see `CNAME`).

## Hard rules

- **Static only.** Plain HTML, CSS and JavaScript. No backend, no build step, no package manager,
  no framework, no Jekyll (`.nojekyll` turns it off on GitHub Pages).
- **Must work in three places:** on GitHub Pages, with `./run.sh`, and opened straight from disk
  (`file://`). That means:
  - classic `<script src defer>` only, never `type="module"` (modules are blocked on `file://`);
  - no `fetch()` of local files (blocked on `file://`): data lives in `assets/js/config.js` as a
    JS global, not in a `.json` file;
  - relative links (`privacy.html`, `assets/...`), never root-absolute `/...`. The one exception
    is `404.html`, which sets `<base href="/">` because GitHub serves it at any missing path.
- **Public repository: no personal data** except the name "Daniele Maddaluno" and the illustrated
  avatar (`assets/images/avatar.jpg`). No real photos, phone numbers, addresses, employer, personal
  social accounts or personal email. The only contact is `support@madx.it`. GitHub links go to the
  `madxit` organization (header icon) and to repositories listed in `config.js`, which may live under
  `danielemaddaluno`. Strip metadata (EXIF/GPS) from any image before adding it.
- **English only** for site content, code comments and docs.
- **External requests are limited to** `api.github.com` (project list) and
  `googletagmanager.com` (analytics, only after consent). Do not add CDNs, web fonts or icon kits;
  icons are inline SVG.

## Layout

```
index.html            Home: avatar, name, bio, links, project filters and the single project list
privacy.html          Privacy and cookie notice (keep in sync with analytics.js)
404.html              Served by GitHub Pages for missing paths
assets/css/style.css  All styles; colors are custom properties on :root with a dark override
assets/js/config.js   Content: GitHub sources, types, contexts, topic mapping, repo overrides,
                      non-GitHub projects
assets/js/main.js     Fetches repos, merges them with config.js, renders the list and filters
assets/js/analytics.js  Consent banner + Google Analytics 4
assets/images/        avatar.jpg (web copy of avatar.tiff), favicon-32.png and
                      apple-touch-icon.png generated from it
sitemap.xml, robots.txt, CNAME, .nojekyll
```

There is no templating: **nav and footer markup is repeated in every page**. When adding, renaming
or removing a page, update the nav and footer in every page and `sitemap.xml`.

## One list, two labels per project

All projects live in one list on `index.html`. Every project has exactly one **type** (what it is)
and one **context** (what it relates to), shown as two labels above its title, e.g.
`[EDUCATION] [COURSE]`.

| Type id | Filter / label | Use for |
|---|---|---|
| `app` | Apps / App | Desktop and web apps, browser extensions, platforms (the default) |
| `tool` | Tools / Tool | Scripts and ready-made environments that automate a job |
| `library` | Libraries / Library | Code meant to be reused in other projects |
| `template` | Templates / Template | Starters and examples to build on |
| `course` | Courses / Course | Slides and code from classes |

| Context id | Tag | Use for |
|---|---|---|
| `tech` | Tech | Software and developer tools (the default) |
| `education` | Education | Anything made for schools, teachers or students |
| `trading` | Trading | Tools and research for the financial markets |

- **Filters are by type.** Above the list, `main.js` renders one filter per type that has at least
  one project (empty types are hidden, never shown as "coming soon"), each with its count, in the
  order of `types` in `config.js`. The active filter is kept in the URL hash as the lowercase plural
  title, so `https://madx.it/#courses` opens already filtered.
- **Contexts are a colored tag**, not a filter. Each context needs a color token `--ctx-<id>` in
  `style.css` (light and dark blocks) and a `.tag[data-context="<id>"]` rule. The type label is
  neutral.

## How projects reach the site

1. Sources are set in `config.js` → `github`:
   - `accounts`: every public, non-fork repo of these accounts is listed (`madxit`);
   - `repos`: single repos from other accounts as `owner/name` (the selected ones from the personal
     account `danielemaddaluno`, which also holds many forks and old experiments).
2. `main.js` calls `GET https://api.github.com/users/<owner>/repos` once per owner (paginated, 100 per
   page) from the visitor's browser and keeps what the sources allow. Unauthenticated calls are
   limited to 60 per hour per IP, so the result is cached in `localStorage` (`madx:repos:v2`) for
   `github.cacheMinutes`; the cache is invalidated when the sources change.
3. Each repo's type and context come from `repos[name]` in `config.js`, else from its GitHub topics
   (see `topics`), else the defaults (`app`, `tech`).
4. Hidden: forks, repos with the `portfolio-hide` topic, and repos with `hidden: true` in `config.js`.
5. `repos[name]` can override `title`, `description`, `tech`, `links`, `homepage` and `featured`.
   Repo descriptions on GitHub are often in Italian or missing, so keep an English `description`
   here for every listed repo. These entries are also the fallback list when the API is unreachable.
   Check every extra link before adding it (release downloads, Docker Hub, Maven Central...).
6. Work without a public repo (for example the JobGate websites) goes in `projects`.
7. Sorting: `featured` first, then most recent push, then title.

Rendering builds DOM nodes with `textContent`; never inject API data with `innerHTML`.

## Analytics

- GA4 measurement ID and production hosts are constants at the top of `assets/js/analytics.js`.
- Nothing loads until the visitor clicks **Accept**. The choice is stored in `localStorage`
  (`madx:consent:v1`) for about 180 days. **Decline** must stay as easy as **Accept**.
- GA never loads outside `madx.it` / `www.madx.it`, so local previews do not pollute statistics.
- Custom events, sent from `main.js` through `window.madxTrack()`:
  - `project_click` (`project`, `category` = the project's type id, `link_type` = the link label
    in lowercase) when a project link is clicked;
  - `project_filter` (`category` = the selected type id, or `all`) when a filter is selected;
  - `contact_click` (`method`: `email` for any `mailto:` link, otherwise the link's
    `data-contact` value, e.g. `github`) when a contact link is clicked.
- In GA, `project_click` and `contact_click` are key events (counted once per session), and
  `project`, `category`, `link_type`, `method` are registered as event-scoped custom dimensions.
  A new event parameter is invisible in reports until it is registered there too.
- Outside production, `madxTrack()` logs events to the browser console instead of sending them,
  which is how to test tracking locally (accept the banner first).
- If tracking changes (new tool, new cookies, new events with personal data), update `privacy.html`.

## Style

The look comes from the old Indigo Jekyll theme the site used to run on: Helvetica Neue, grey
text, indigo accent (`#4b0082`, lighter in dark mode), round avatar above a centered home header,
thin navigation, lists separated by a rule with a small square marker. Keep it minimal and
typographic. Dark mode follows `prefers-color-scheme`.

Browsers other than Safari cannot display TIFF, so the page uses `avatar.jpg`. To change the
avatar, replace `avatar.tiff` and regenerate the web files on macOS:

```sh
cd assets/images
sips -s format jpeg -s formatOptions 85 avatar.tiff --out avatar.jpg
sips -s format png -z 180 180 avatar.tiff --out apple-touch-icon.png
sips -s format png -z 32 32 avatar.tiff --out favicon-32.png
```

## Run and check

```sh
./run.sh            # http://localhost:3000 (python3 -m http.server)
open index.html     # file:// must keep working too
```

Before calling a change done, check: light and dark mode, a ~375px wide viewport, the browser
console (no errors), and the offline fallback (block `api.github.com` in DevTools and clear
`localStorage`).

## Git and deploy

Git flow: day-to-day work on `develop`, releases merged into `main`. GitHub Pages publishes
`main` from the repository root (Settings → Pages → Deploy from a branch). Commit or push only
when asked.
