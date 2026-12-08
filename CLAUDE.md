# CLAUDE.md

Portfolio of Daniele Maddaluno, published by GitHub Pages at <https://madx.it> (see `CNAME`).
This file is the memory of the project: conventions, the reasons behind them, the Google Analytics
setup that lives outside the code, and the current status. Keep it up to date when any of these
change, especially the **Status** section at the end.

## The one rule: plain HTML, CSS and JavaScript

The site must keep working **simply as HTML, CSS and JS**:

- No backend, no build step, no package manager (no npm, no `package.json`), no framework, no
  bundler, no transpiler, no Jekyll (`.nojekyll` turns it off on GitHub Pages).
- It must work in three places: on GitHub Pages, with `./run.sh`, and opened straight from disk
  (`file://`). Therefore:
  - classic `<script src defer>` only, never `type="module"` (modules are blocked on `file://`);
  - no `fetch()` of local files (blocked on `file://`): data lives in `assets/js/config.js` as a
    JS global, not in a `.json` file;
  - relative links (`privacy.html`, `assets/...`), never root-absolute `/...`. The one exception
    is `404.html`, which sets `<base href="/">` because GitHub serves it at any missing path.
- The tests follow the same rule: a plain HTML page (`tests/`), no test framework.

## Other hard rules

- **Public repository: no personal data** except the name "Daniele Maddaluno" and the illustrated
  avatar (`assets/images/avatar.jpg`). No real photos, phone numbers, addresses, employer, personal
  social accounts or personal email. The only contact is `support@madx.it`. GitHub links go to the
  `madxit` organization (header icon) and to repositories listed in `config.js`, which may live under
  `danielemaddaluno`. Strip metadata (EXIF/GPS) from any image before adding it.
- **English only** for site content, code comments and docs (the owner writes to assistants in
  Italian; answer in the language they use).
- **External requests are limited to** `api.github.com` (project list) and
  `googletagmanager.com` (analytics, only after consent). Do not add CDNs, web fonts or icon kits;
  icons are inline SVG.
- **Run the tests** (`tests/run.sh`, or `./run.sh` and open `/tests/`) after every change, and
  add or update tests when behavior changes.
- **Git:** never commit, push or release unless asked. The owner commits and releases; prepare the
  changes and guide them.

## Layout

```
index.html            Home: avatar, name, bio, links, type filters and the single project list
privacy.html          Privacy and cookie notice (keep in sync with analytics.js)
404.html              Served by GitHub Pages for missing paths (<base href="/">)
assets/css/style.css  All styles; colors are custom properties on :root with a dark override
assets/js/config.js   Content: GitHub sources, types, contexts, topic mapping, repo overrides,
                      non-GitHub projects
assets/js/main.js     Fetches repos, merges them with config.js, renders the list and filters;
                      exposes window.PortfolioCore for the tests
assets/js/analytics.js  Consent banner + Google Analytics 4, window.madxTrack()
assets/images/        avatar.tiff (source), avatar.jpg, favicon-32.png, apple-touch-icon.png
tests/index.html      Test page: loads style.css, config.js, main.js, harness.js, tests.js
tests/harness.js      ~100-line test runner (T.test, T.assert, T.equal, T.waitFor)
tests/tests.js        The tests
tests/run.sh          Headless run with Chrome; exit code 1 on failure
sitemap.xml, robots.txt, CNAME, .nojekyll, run.sh (python3 -m http.server, port 3000)
```

There is no templating: **nav and footer markup is repeated in every page** (a test checks the
footers are identical). When adding, renaming or removing a page, update the nav and footer in
every page, `sitemap.xml`, and the `PAGES` list in `tests/tests.js`.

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
| `tech` | Tech | Software, developer tools and maker projects (the default) |
| `education` | Education | Anything made for schools, teachers or students |
| `trading` | Trading | Tools and research for the financial markets |

- **Filters are by type.** Above the list, `main.js` renders one filter per type that has at least
  one project (empty types are hidden, never shown as "coming soon"), each with its count, in the
  order of `types` in `config.js`. The active filter is kept in the URL hash as the lowercase plural
  title, so `https://madx.it/#courses` opens already filtered.
- **Contexts are a colored tag**, not a filter. Each context needs a color token `--ctx-<id>` in
  `style.css` (light and dark blocks) and a `.tag[data-context="<id>"]` rule (a test checks this).
  The type label is neutral.

## How projects reach the site

1. Sources are set in `config.js` → `github`:
   - `accounts`: every public, non-fork repo of these accounts is listed (`madxit`);
   - `repos`: single repos from other accounts as `owner/name` (the selected ones from the personal
     account `danielemaddaluno`, which also holds many forks and old experiments). Each of these
     must also have an entry in `repos` with an English description (a test checks this).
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
   Read the repo's README before describing it, and check every extra link before adding it
   (release downloads, Docker Hub, Maven Central...): e.g. the Google Play demo of
   Android Update Checker no longer exists, so it is not linked.
6. Work without a public repo (for example the JobGate websites) goes in `projects`.
7. Sorting: `featured` first, then most recent push, then title.

Rendering builds DOM nodes with `textContent`; never inject API data with `innerHTML` (a test
feeds HTML into a description and checks it stays text).

## Privacy and GDPR

The site targets Italy/EU visitors, so it follows the GDPR and the Italian Garante's cookie
guidelines (10 June 2021, plus later decisions on banners). Reviewed on 2026-12-01. Keep it so:

- **Before consent, nothing non-essential runs.** The only third party contacted is GitHub, Inc.
  (it hosts the site and serves the project list API; legitimate interest; GitHub is in the EU–U.S.
  Data Privacy Framework and logs Pages visitors' IPs for security). Google Analytics loads only
  after Accept. Any new external resource (font, CDN, embed, iframe, widget) is a new data transfer:
  avoid it; if unavoidable, load it only after consent and document it in `privacy.html`.
- **Banner** (`analytics.js` + `.consent` in `style.css`): a small card in the bottom-right corner,
  no overlay and no cookie wall. It must keep: a short notice (technical storage only, analytics
  with consent), a link to `privacy.html`, **Decline and Accept with identical styling**, and an
  **X that equals Decline**. Scrolling is never consent. Every choice (X included) is remembered for
  ~6 months, then asked again; the banner must not reappear on every visit. "Cookie settings" in
  every footer reopens it, shows the current choice, and lets consent be withdrawn; withdrawing
  deletes the `_ga` cookies.
- **To ask everyone again** (e.g. new tracking or new purposes), bump the version in `CONSENT_KEY`
  (`madx:consent:v1` → `v2`) and update the storage table in `privacy.html`.
- **`privacy.html` is the full notice** (GDPR Art. 13): controller and contact, a table of every
  processing with purpose, legal basis and retention, a table of every cookie and local storage key
  (name, kind, purpose, duration), recipients and transfers, choices, rights, complaint to the
  Garante, last-updated date. A test checks it lists every storage key and the GA cookie names
  used by the code; update its date whenever it changes.
- Tests guard the banner: position and size, X behavior, identical buttons, choice remembered after
  reload, "Cookie settings" withdrawal.

## Analytics

### In the code

- GA4 measurement ID `G-R543R4KZJH` and the production hosts are constants at the top of
  `assets/js/analytics.js`.
- Nothing loads until the visitor clicks **Accept** ("basic" consent mode: gtag is not even
  downloaded before). The choice is stored in `localStorage` (`madx:consent:v1`) for about 180 days.
  See "Privacy and GDPR" above for the banner rules. Google signals and ad personalization are off,
  cookies last about 13 months.
- GA never loads outside `madx.it` / `www.madx.it`, so local previews and tests do not pollute
  statistics. There, after Accept, `madxTrack()` logs events to the browser console instead.
- Custom events, sent from `main.js` through `window.madxTrack()`:
  - `project_click` (`project`, `category` = the project's type id, `link_type` = the link label
    in lowercase) when a project link is clicked;
  - `project_filter` (`category` = the selected type id, or `all`) when a filter is selected;
  - `contact_click` (`method`: `email` for any `mailto:` link, otherwise the link's
    `data-contact` value, e.g. `github`) when a contact link is clicked.
- If tracking changes (new tool, new cookies, new events or parameters), update `privacy.html`
  and the GA setup below.

### In the Google Analytics web UI (property for madx.it, stream ID above)

Done by the owner on 2026-11-30:

- Enhanced measurement on: page views, scrolls, outbound clicks, file downloads. Off: site search,
  form interactions, video. **"Page changes based on browser history events" is off**, because the
  filters change the URL hash and must not count as page views.
- Data retention: 14 months. Google signals: off.
- Custom dimensions (scope Event): `project`, `category`, `link_type`. A new event parameter is
  invisible in reports until it is registered here too (type the name; GA only suggests
  parameters it has already received).
- Key event `project_click`: created with "Create with code", no default value, counted
  **once per session**. Key events now live under Admin → Data display → Events → Key events.
- Recommended for GDPR (asked on 2026-12-01, see Status): in Admin → Account settings, check that
  the Data Processing Terms are in place (accepted automatically for EEA accounts) and turn off the
  "Data sharing settings" not needed (keep at most "Technical support").

## Style

The look comes from the old Indigo Jekyll theme the site used to run on: Helvetica Neue, grey
text, indigo accent (`#4b0082`, lighter in dark mode), round avatar above a centered home header,
thin filter links, lists separated by a rule with a small square marker. Keep it minimal and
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
./run.sh            # http://localhost:3000 (python3 -m http.server); tests at /tests/
open index.html     # file:// must keep working too
tests/run.sh        # headless tests (python3 + Chrome); prints PASS/FAIL, exit 1 on failure
```

Before calling a change done: tests pass, and a look at light and dark mode, a ~375px wide
viewport and the browser console (no errors). Headless Chrome can screenshot pages, e.g.
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1280,1600
--virtual-time-budget=8000 --screenshot=out.png http://localhost:3000/` (its minimum window width
is about 500px, which is already the mobile layout).

## Git and deploy

Git flow without the CLI: day-to-day work on `develop`, releases merged into `main` with merge
commits named `Finish Release-x.y.z` and tags `Release-x.y.z`. GitHub Pages publishes `main` from
the repository root (Settings → Pages → Deploy from a branch). Never commit, push or release
unless asked.

**Version number.** The only place it lives in the files is the footer of every page
(`<span data-version>vX.Y.Z</span>`, written in the HTML so it shows without JS). For a release:
bump it in `index.html`, `privacy.html` and `404.html` on `develop` (the tests check that the
footers are identical and that the version looks like `vX.Y.Z`), commit as `Version x.y.z`, then:

```sh
git checkout main && git merge --no-ff develop -m "Finish Release-x.y.z"
git tag -a Release-x.y.z -m "Release-x.y.z" && git push origin main --tags
git checkout develop && git merge main && git push origin develop
```

Then update the **Status** section below.

## Decisions and why

- **Jekyll removed** (Nov 2026): the old site was the Indigo theme with only demo content; plain
  files are simpler and meet the "HTML/CSS/JS only" rule.
- **Illustrated avatar** instead of a photo or the old "DM" logo: the owner's choice; no real photos.
- **Contact** only through `support@madx.it` and GitHub; personal social links were removed.
- **One list instead of section pages**, with **filters by type** and a **context tag**: types
  answer "what is it", contexts answer "is it about school, trading or general tech". Both were
  requested by the owner; "Tools" was added because some projects are neither apps nor templates.
- **`lancia_y_gear_knob` is a Tool in Tech** (2026-12-08): the owner does not want a "3D prints"
  type; its Python pipeline generates and checks the printable part, so Tool fits best. Its "STL
  file" link points to `output/v05/`: update it when the repo publishes a newer version.
- **JobGate** is a non-GitHub project in context `education` (a school placement portal).
- **Empty types and contexts are hidden**: Trading has no projects yet and appears by itself when
  one gets the `trading` context.
- **Cookie banner + basic consent mode**: the site targets Italy/EU, where analytics cookies need
  consent. Accepted trade-off: only visitors who accept are counted.
- **Small bottom-right banner** (owner's request, 2026-12-01): less invasive than a wide bottom bar,
  still compliant because it is clearly visible, has the X and equal Accept/Decline.
- **GitHub API called from the browser without consent**: acceptable because GitHub already
  receives the visitor's IP as the host of the site (same recipient, legitimate interest, DPF),
  and it is disclosed in `privacy.html`. Moving to a server-generated list would need a build or
  a GitHub Action, against the "plain files" rule.
- **No UTM on the GitHub profile link**: GitHub already sends the referrer; UTM links are for
  places that don't (CV PDF, email signature).

## Status (update this section when things change)

As of 2026-12-08:

- **Live:** release 2.0.1 on `main` (types, contexts, 15 projects).
- **On `develop`, pushed but not released** (commit 8bdfb52): the browser tests (`tests/`),
  `window.PortfolioCore` in `main.js`, `robots.txt` (`Disallow: /tests/`), the GDPR review (new
  bottom-right banner with X, full notice in `privacy.html`) and these docs.
- **Uncommitted on `develop`, ready for release 2.0.2:** the project
  `danielemaddaluno/lancia_y_gear_knob` (Tool, Tech; 16 projects) and the version `v2.0.2` in
  every footer. After the release, mark 2.0.2 as live here.
- **Done in GA:** see "In the Google Analytics web UI" above.
- **Waiting on the owner (manual, outside the repo):**
  - GA: check the Data Processing Terms and turn off unneeded Data sharing settings
    (Admin → Account settings).
  - GA: create key event `contact_click` (Create with code, no value, once per session) and
    custom dimension `method` (Event). Asked on 2026-11-30, not confirmed yet.
  - GA: check Reports → Realtime on the live site (Accept, click a filter and a project).
  - GitHub: set the `madxit` organization's Website field to `https://madx.it` (still empty).
  - Search Console: Domain property `madx.it` verified via DNS TXT, then submit `sitemap.xml`
    (Indexing → Sitemaps) and link it in GA (Admin → Product links → Search Console links).
- **Open questions for the owner:**
  - Add or swap `danielemaddaluno/school-latex-yml` (newer 2024 LaTeX course template, also ships
    `codes.zip`) next to or instead of `latex-yml`?
  - Feature `Android-Update-Checker` (★126, last push 2019, so it sorts last)?
  - Add other personal repos, e.g. `gradle-jcenter-publish` (★81) or `self-service-password`?
