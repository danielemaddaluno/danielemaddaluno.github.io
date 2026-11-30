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
  social accounts or personal email. The only contact is `support@madx.it`; the only profile link
  is `https://github.com/madxit`. Strip metadata (EXIF/GPS) from any image before adding it.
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
assets/js/config.js   Content: categories, topic mapping, repo overrides, non-GitHub projects
assets/js/main.js     Fetches repos, merges them with config.js, renders the lists
assets/js/analytics.js  Consent banner + Google Analytics 4
assets/images/        avatar.jpg (web copy of avatar.tiff), favicon-32.png and
                      apple-touch-icon.png generated from it
sitemap.xml, robots.txt, CNAME, .nojekyll
```

There is no templating: **nav and footer markup is repeated in every page**. When adding, renaming
or removing a page, update the nav and footer in every page and `sitemap.xml`.

## One list, tagged by context

All projects live in one list on `index.html`. Each project has exactly one **category**, the
context it belongs to, shown as a colored tag above its title:

| id | Tag | Meaning |
|---|---|---|
| `software` | Software | Developer tools, apps and platforms (the default) |
| `education` | Education | Built for schools, teachers and students |
| `trading` | Trading | Tools and research for the financial markets |

- Categories are defined in `config.js` (`categories`; their order is the filter order). Each one
  needs a matching color token `--cat-<id>` in `style.css`, in both the light and dark blocks, plus a
  `.tag[data-category="<id>"]` rule.
- Above the list, `main.js` renders one filter per category that has at least one project (empty
  categories are hidden, never shown as "coming soon"), each with its count. The active filter is
  kept in the URL hash, so `https://madx.it/#education` opens already filtered.

## How projects reach the site

1. `main.js` calls `GET https://api.github.com/users/madxit/repos` from the visitor's browser
   (unauthenticated: 60 requests per hour per IP) and caches the result in `localStorage`
   (`madx:repos:v1`) for `github.cacheMinutes`.
2. Each repo's category is: `repos[name].category` in `config.js`, else the first of its GitHub
   topics found in `topics`, else `defaultCategory` (`software`).
3. Hidden: forks, repos with the `portfolio-hide` topic, and repos with `hidden: true` in `config.js`.
4. `repos[name]` can override `title`, `description`, `tech`, `links` and `featured`. Repo
   descriptions on GitHub are often in Italian, so keep an English `description` here for every
   listed repo. These entries are also the fallback list when the API is unreachable.
5. Work without a public repo (for example the JobGate websites) goes in `projects`.
6. Sorting: `featured` first, then most recent push, then title.

Rendering builds DOM nodes with `textContent`; never inject API data with `innerHTML`.

## Analytics

- GA4 measurement ID and production hosts are constants at the top of `assets/js/analytics.js`.
- Nothing loads until the visitor clicks **Accept**. The choice is stored in `localStorage`
  (`madx:consent:v1`) for about 180 days. **Decline** must stay as easy as **Accept**.
- GA never loads outside `madx.it` / `www.madx.it`, so local previews do not pollute statistics.
- Custom events, sent from `main.js` through `window.madxTrack()`:
  - `project_click` (`project`, `category`, `link_type`) when a project link is clicked;
  - `project_filter` (`category`) when a filter is selected;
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
