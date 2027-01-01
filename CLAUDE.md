# CLAUDE.md

Portfolio of Daniele Maddaluno, published by GitHub Pages at <https://madx.it> (see `CNAME`).
This file is the memory of the project: conventions, the reasons behind them, the Google Analytics
setup that lives outside the code, and what is released. Keep it up to date when any of these
change, especially the **Status** section at the end.

**This file is public** (in the repository and at `madx.it/CLAUDE.md`): only rules and decisions that
anyone may read. Private notes (open questions, pending tasks, security findings not fixed yet, how the
private projects were run for the pictures) go in `CLAUDE.local.md`, which is in `.gitignore`: read it
too when it exists, and never copy its content into a committed file.

## The one rule: plain HTML, CSS and JavaScript

The site must keep working **simply as HTML, CSS and JS**:

- No backend, no build step, no package manager (no npm, no `package.json`), no framework, no
  bundler, no transpiler, no Jekyll (`.nojekyll` turns it off on GitHub Pages).
- It must work in three places: on GitHub Pages, with `./run.sh`, and opened straight from disk
  (`file://`). Therefore:
  - classic `<script src defer>` only, never `type="module"` (modules are blocked on `file://`);
  - no `fetch()` of local files (blocked on `file://`): data lives in `assets/js/config.js` as a
    JS global, not in a `.json` file;
  - relative links (`privacy.html`, `assets/...`; `../../assets/...` from the project pages), never
    root-absolute `/...`. The one exception is `404.html`, which sets `<base href="/">` because
    GitHub serves it at any missing path;
  - what the pages have in common is written once, in `assets/js/layout.js` (see "Common parts"): the
    browser puts it in place, there is no command to run and nothing to generate;
  - links name a file, never a folder: `projects/nite/index.html`, not `projects/nite/` (from disk a
    folder opens as a list of files; a test checks it). Only canonical, `og:url` and `sitemap.xml` use
    the short public address `https://madx.it/projects/nite/`.
- The tests follow the same rule: a plain HTML page (`tests/`), no test framework.

## Other hard rules

- **Public repository: no personal data** except the name "Daniele Maddaluno" and the illustrated
  avatar (`assets/images/avatar.jpg`). No real photos, phone numbers, addresses, employer or
  personal email. The contacts are `support@madx.it` and the LinkedIn profile `maddaluno`, the only
  personal social account on the site (owner's request, 2026-12-24). GitHub links go to the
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

## Before every commit: no sensitive data

Everything committed here is public **forever**: deleting a file later does not remove it from the
history. This holds for every file: pages, `config.js`, comments, tests, docs, this file, images, and
for commit messages too. Whoever prepares a change (assistants included) must check
the whole diff first, and stop and ask the owner in case of doubt.

Never commit:

- passwords, API keys, tokens, private keys, `.env` files, database dumps, configuration of real servers;
- personal data of anyone: names, faces, emails, phone numbers, addresses, tax codes, accounts. The only
  exceptions are the ones in "Public repository" above;
- real data of students, companies, customers or traders, even partly covered or blurred too lightly;
- internal notes: weak points not fixed yet, remarks on third parties, private paths of the computer.

How to check:

```sh
git status --short && git diff --cached --stat     # only the files you expect
git diff --cached -U0 | grep -nE '^\+.*(AIz[a]|gh[p]_|AKI[A]|PRIVATE KE[Y]|[/]Users/|[p]assword *[:=]|@(gmail|outlook|hotmail|icloud|yahoo)[.])'
```

The second command must print nothing. It only finds the obvious cases, so also read the diff and open
**every new image at full size**: small text, browser tabs, avatars, reflections, map positions. Convert
images without metadata. The author email of the commits is the only personal email allowed to be visible
(owner's decision, 2026-12-24); it still must not appear inside the files.

If something sensitive was committed: do not push, tell the owner. If it was already pushed, a password or
key must be changed at once, because rewriting the history does not recall the copies already made.

## Layout

```
index.html            Home: avatar, name, bio, links, type filters and the single project list
projects/<id>/        Pages of a project, same folder name as its id in config.js and as its images:
                      index.html is the overview, the other files are its subpages
  jobgate/            index (with the two real cases), access, students, companies, staff
  xlearno/            index only: the home of the family Vocabia and Chinastic belong to
  vocabia/            index, play (the three modes, with a video each), places, technology
  chinastic/          index, watch-and-read, characters, words
  nite/               index (2017-2019, discontinued), android, ios, backend, website, design
  traderbay/          index (2021-2022, discontinued), backend, trading-desk, website
  cardreader/         index only (2021)
  subtitlit/          index only (2022)
  arts/               index only: the animations of arts.js
  screenlight/        index only (2014)
  itnews/             index only (2013-2019)
privacy.html          Privacy and cookie notice (keep in sync with analytics.js)
404.html              Served by GitHub Pages for missing paths (<base href="/">)
assets/css/style.css  All styles; colors are custom properties on :root with a dark override
assets/js/config.js   Content: version and contact, GitHub sources, types, contexts, topic mapping,
                      repo overrides, non-GitHub projects with the list of their pages
assets/js/layout.js   What every page has in common: bar at the top, previous and next page, footer
assets/js/main.js     Fetches repos, merges them with config.js, renders the list and filters;
                      exposes window.PortfolioCore for the tests
assets/js/gallery.js  Image viewer of the project pages (see "Pictures and the image viewer")
assets/js/dragon.js   Little C Dragon at the top of projects/chinastic/index.html (see "The mascot of Chinastic")
assets/js/arts.js     Animations of projects/arts/index.html (see "The animations of Arts")
assets/js/analytics.js  Consent banner + Google Analytics 4, window.madxTrack()
assets/images/        avatar.tiff (source), avatar.jpg, favicon-32.png, apple-touch-icon.png
assets/images/phones/ Frames of the phones around the pictures (see "Phones around the pictures")
assets/images/<id>/   Pictures of the pages in projects/<id>/ (WebP), cover.jpg for og:image, videos (MP4)
tests/index.html      Test page: loads style.css, the scripts it tests, harness.js, tests.js
tests/harness.js      ~100-line test runner (T.test, T.assert, T.equal, T.waitFor)
tests/tests.js        The tests
tests/run.sh          Headless run with Chrome; exit code 1 on failure
sitemap.xml, robots.txt, CNAME, .nojekyll, run.sh (local server in Python, port 8080)
```

### Common parts: change them in one place

Never copy a common part into the pages (owner's request, 2026-12-25). `layout.js` draws them in the
browser, on GitHub Pages and from disk alike:

| To change | Edit |
|---|---|
| Version number, contact address, name in the bar and in the footer | `site` in `config.js` |
| Pages of a project, their names and their order | `pages` of the project in `config.js` |
| Addresses where a project is online (the two JobGate portals, xlearno.com, chinastic.com) | `sites` of the project in `config.js` |
| Note at the end of the pages of a project ("the data is invented"...) | `note` of the project in `config.js` |
| Markup of bar, links to the previous and next page, footer | `layout.js`, with the styles `.bar`, `.pager`, `.footer` |

A page only holds the empty places (`data-bar`, `data-sites`, `data-note`, `data-footer`; see the comment at
the top of `layout.js`), each with one plain link, so that without JavaScript one can still go back and read
the privacy notice. A test checks that nothing else is written there. What stays in every page is its own
`<head>`: title, description and `og:` tags must be in the HTML, because the services that show link
previews do not run JavaScript.

**To add a page to a project:** copy a page of the same project, change `<head>` and `<main>`, add it to
`pages` in `config.js`, to `sitemap.xml` and to `PAGES` in `tests/tests.js`, and link it from the overview.

### Navigation

- **Bar** (every page except home and 404): always in view. "← Projects", then the pages of the project
  starting with the overview, which goes by the name of the project, then the name of the owner, which leads
  home. On a phone the pages scroll sideways and the name is left out.
- **"← Projects" leads back to the project in the list**, not to the top of the home page: it opens
  `index.html#<project id>`; `main.js` scrolls there, marks the project for a moment and cleans the address.
- **End of each page:** previous and next page, through the whole project and then to the next one, in the
  order of `projects` in `config.js`. At both ends there is "All projects".
- **Home:** the filters stay in view while the list scrolls; a new choice starts from its first project. On a
  phone they leave out the counts, so that all of them fit on one line.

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
6. Work without a public repo (for example the JobGate websites) goes in `projects`. With
   `page: 'projects/<id>/index.html'` the title and a "Learn more" link open a page of this site (same tab) that
   presents the project; the external links then live on that page, not in the list: write them in `sites`
   and `layout.js` shows them with `data-project`, `data-category` and `data-link`, so `project_click` keeps
   working there. Subpages live in the same folder (`projects/nite/ios.html`) and are listed in `pages`; the
   tests check that the list matches the files and that the overview links them.
7. Sorting: `featured` first, then most recent push, then title.

Rendering builds DOM nodes with `textContent`; never inject API data with `innerHTML` (a test
feeds HTML into a description and checks it stays text).

## Pictures and the image viewer

On every page with pictures (all the ones in `projects/`) a click on a picture
opens it at full window size, with title and text of its caption, and the arrows go through all the
pictures of the page (owner's request, 2026-12-24). `gallery.js` does it with a native `<dialog>`
and no per-page setup. For a new page:

- include `<script src="../../assets/js/gallery.js" defer></script>`;
- write every picture inside a `<figure>` as a link to its own file (a test checks both), so that
  it still opens without JavaScript, followed by
  `<figcaption><strong>Title</strong>Text</figcaption>`. The viewer reads the caption from the
  page; without one it shows the `alt` text.

The big arrows must not get a frame or a colored border when used (owner's request, 2026-12-24): on
keyboard focus only the arrow itself lights up (a test checks it).

Images that lead to another page (the product lists of the overview pages) stay outside `<figure>`.

### Phones around the pictures

Pictures taken on a phone are shown inside one (owner's request, 2026-12-28), in the pages and in the viewer.
The files stay plain screenshots: `style.css` lays the frame on top of them, wherever `data-phone` is written on
the element that holds the `<img>`:

| `data-phone` | For | Frame | Picture |
|---|---|---|---|
| `android` | Android apps (Nite) | Pixel 3, 2018 | 600x1200 |
| `ios` | iPhone apps (Nite) | a phone of no brand, drawn for this site | 600x1305 |
| `web` | Websites seen from a phone | Pixel 9 | 600x1347 |

- The picture is the **whole screen**, status bar included, in the exact proportions of the table (a test checks
  it). For the websites the status bar and the strip at the bottom were added to a 390x790 screenshot: 76 px
  above and 55 below, in the colors of the page, with room for the camera.
- The Pixels are Google's own frames, from Android Studio (Android Open Source Project, Apache License 2.0;
  credit in `README.md`).
- **Do not use Apple's frames, nor draw an iPhone.** [Apple's guidelines](https://developer.apple.com/app-store/marketing/guidelines/)
  (read on 2026-12-28) want its pictures alone, never next to other phones, without shadows and with nothing
  overlapping, and forbid illustrations of its products. They do allow a generic phone without details
  that are only Apple's: so no camera pill, no volume buttons on the left.

The layout classes of these pages start with `nite-` because they were born for Nite; the other
projects use the same ones.

## The mascot of Chinastic

Little C Dragon (小C龙) stands above the title of `projects/chinastic/index.html`, centered and as big as the avatar
on the home page (owner's request, 2026-12-27). `dragon.js` makes it walk in from the left, eat 中 and 文 and curl up
into the logo: about 4 seconds, once for each visit of the page, then it only blinks.

- **An SVG drawn by the browser, not one of the clips of Chinastic's marketing**, which show the same journey: a clip
  that starts by itself would break the rules of "Videos", would be a coloured box on the page (also in dark mode),
  and ends on an address.
- The page holds the finished logo: without JavaScript, or with "reduce motion" on, that is what one sees.
- The shapes and the journey come from Chinastic (its `src/lib/dragon.ts`). If the logo changes there, change
  `LOGO` in `dragon.js` and the `<svg>` in the page together (a test checks that they match), and retake the pictures.

### The logos of xlearno and Vocabia

They stand in the same place (`.mascot`, owner's request of 2026-12-30 for Vocabia), drawn in the page as an inline
SVG; with `mascot-blink` the eyes blink, in CSS only, and not with "reduce motion" on. The drawings come from the
program that makes all the letters of xlearno (its `site/letters.js`; copies in Vocabia's `public/logo.svg` and in
xlearno's favicon): if they change there, change them here and retake the pictures. The x is shown in its frame,
because without it the dark letter would get lost in dark mode.

## The animations of Arts

`arts.js` draws them live on a `<canvas>` (owner's request, 2026-12-31: GIFs weighed 16 MB). `data-art="<name>"` on the
link of a picture puts the canvas on top of it, in the page and in the image viewer. The picture (800x800 WebP, a frame
drawn by the same code) is what one sees without JavaScript or with "reduce motion" on. Only the animations on the screen are
drawn. The owner chose these nine: do not add the others of the collection. Keep the credit to the OpenProcessing sketch.

## Videos

Short clips of the applications (xlearno, Vocabia, Chinastic, CardReader and Subtitl'it), files of this site like the pictures: no YouTube,
no embeds, so no new recipient of data. A test checks these rules:

- `<video class="nite-shot" controls muted loop playsinline preload="none" width height poster aria-label>`
  inside a `<figure>` with its `<figcaption>`: nothing is downloaded or played until the visitor presses play;
- the exception is CardReader, whose voice is part of what it does (owner's request, 2026-12-31): `data-sound` instead of
  `muted loop`, and a caption that announces it. The voice was recorded from the app itself, which uses the one of Android.
  **Never use the voices of macOS**: their licence does not allow publishing them;
- MP4 (H.264, 30 fps, 1280x800), no audio track (but for the exception above), 15-30 seconds, under 3 MB, with `-map_metadata -1` and
  `-movflags +faststart`. The poster is a frame of the clip, `<name>-poster.webp`;
- the rules of the screenshots below apply too: local copy, invented data, and the note on the page says
  that clips are silent and shortened.

Browsers jump to another point of a video (and Safari plays it at all) only if the server can send a part of a
file: GitHub Pages does, and so does `./run.sh`, which adds this to the web server of Python (2026-12-31; a test checks it).
Do not go back to a plain `python3 -m http.server`.

## Screenshots of real applications

Screenshots are public: never publish real people, companies or contacts.

- **Never photograph a live application with real data in it**, not even to cover the data afterwards. Run
  a separate copy on a local machine, with an empty database filled only with invented data.
- Invented names must look invented: people with color surnames ("Giulia Bianchi"), companies such as
  "Pixel Volpe S.r.l.", traders such as "Amber Falcon", `example.com` addresses, drawn avatars and logos.
- Every page with such pictures says in a note that the data is invented (keep it). Never present
  invented figures as real results.
- Old websites: cover names, reviews and addresses.
- The only real pictures of JobGate are the public home pages of the two portals (owner's request).
- **JobGate is shown from the computer** (owner's request): phone pictures only for the screens that look
  really good there (`phone-*.webp`).
- Format: 1440x900 window at 1.25x (1800x1125 files), phones as in "Phones around the pictures",
  converted with `cwebp -metadata none`. Text and pictures must stay close: use a narrower window when the application
  docks them to the sides.
- The diagram of MAE and MFE of TraderBay is an inline SVG with invented prices (`.trade-diagram`);
  `trade-diagram.webp` is its thumbnail. The three paper boats are shown small (`.nite-screens.icons`).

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
  deletes the `_ga` cookies. A choice made in one tab applies at once to the other open tabs
  (`storage` event; a test checks it).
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
    `data-contact` value: `github` or `linkedin`) when a contact link is clicked.
- If tracking changes (new tool, new cookies, new events or parameters), update `privacy.html`
  and the GA setup below.

### In the Google Analytics web UI (property for madx.it, stream ID above)

Current settings:

- Enhanced measurement on: page views, scrolls, outbound clicks, file downloads. Off: site search,
  form interactions, video. **"Page changes based on browser history events" is off**, because the
  filters change the URL hash and must not count as page views.
- Data retention: 14 months. Google signals: off.
- Custom dimensions (scope Event): `project`, `category`, `link_type`, `method`. A new event parameter is
  invisible in reports until it is registered here too (type the name; GA only suggests
  parameters it has already received).
- Key event `project_click`: created with "Create with code", no default value, counted
  **once per session**. Key events now live under Admin → Data display → Events → Key events.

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
./run.sh            # http://localhost:8080, only from this computer; tests at /tests/
./run.sh 8080 0.0.0.0   # also from a phone on the same network
open index.html     # file:// must keep working too
tests/run.sh        # headless tests (python3 + Chrome); prints PASS/FAIL, exit 1 on failure
```

Before calling a change done: tests pass, and a look at light and dark mode, a ~375px wide
viewport and the browser console (no errors). Headless Chrome can screenshot pages, e.g.
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1280,1600
--virtual-time-budget=8000 --screenshot=out.png http://localhost:8080/` (its minimum window width
is about 500px, which is already the mobile layout).

## Git and deploy

Git flow without the CLI: day-to-day work on `develop`, releases merged into `main` with merge
commits named `Finish Release-x.y.z` and tags `Release-x.y.z`. GitHub Pages publishes `main` from
the repository root (Settings → Pages → Deploy from a branch). Never commit, push or release
unless asked.

**Version number.** It lives in one place: `site.version` in `assets/js/config.js`; the footer of every page
shows it. For a release: change it on `develop`, commit as `Version x.y.z`, then:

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
- **Contact** through GitHub, LinkedIn and `support@madx.it`, as icons on the home page. LinkedIn was put
  back by the owner on 2026-12-24. It is a plain link: no LinkedIn widget, script or badge.
- **One list instead of section pages**, with **filters by type** and a **context tag**: types
  answer "what is it", contexts answer "is it about school, trading or general tech". Both were
  requested by the owner; "Tools" was added because some projects are neither apps nor templates.
- **`lancia_y_gear_knob` is a Tool in Tech** (2026-12-08): the owner does not want a "3D prints"
  type; its Python pipeline generates and checks the printable part, so Tool fits best. Its "STL
  file" link points to `output/v05/`: update it when the repo publishes a newer version.
- **JobGate** is a non-GitHub project in context `education` (a school placement portal). It opens
  its overview page instead of the portals (owner's request, 2026-12-24): the portals need an account,
  so visitors first see what it is, what it is for, and how it looks inside. Same structure as Nite
  (owner's request): overview plus one page for access, students, companies and school staff.
  Message to keep: **students' data are never passed to companies**; students see the offers for
  their own specialisation and decide whether to apply. The links to the two portals (Buzzi and
  Dagomari, Prato) are on every JobGate page.
- **Nite** is a discontinued project in context `tech`, presented as work done from 2017 to 2019
  (owner's request, 2026-12-24): one overview page plus one page per product. `date` is the last
  2019 commit, so it sorts among the projects of that year.
- **TraderBay** is a discontinued project in context `trading`, stopped for lack of funding. The owner
  worked **only on the back end and on the trading desk panel**: say so on every page that shows
  the work of others (the website, the programme, the business). Everything stated about the back end was
  checked in its Git history. The pages offer nothing and say they are not investment advice. `date` is
  the last day of development.
- **xlearno** (added on 2026-12-30, owner's request) is the home of the family of tools Vocabia and Chinastic
  belong to. **One page is enough** (owner's request): it presents the page itself, the x and its animation, and
  leads to the pages of the two tools, which in turn have a short "Part of xlearno". It comes before them in
  `config.js`, so that the links at the end of the pages lead through the family in order. The two tools have
  separate accounts: never write that one account opens both.
- **Vocabia** and **Chinastic** are projects in context `education` (added on 2026-12-24, owner's request,
  with videos). They are **presented as finished products, in the present tense** (owner's request): no
  "in development", "coming soon" or similar. Every page of Chinastic links `chinastic.com` (owner's request,
  2026-12-28) and every page of Vocabia links `xlearno.com/vocabia` (2026-12-30): under the title on the overview, at
  the end on the others. The videos in Chinastic's library are invented
  and drawn for these pictures: never show the real ones, which belong to others. Keep the credits of dictionary, strokes and flags on its overview page.
- **CardReader, Subtitl'it, Arts, ScreenLight and ITNews** (added on 2026-12-31, owner's request) come from private
  repositories: say what they do, never refer to their code. `date` is the last day of the month with most of their commits.
  The school where CardReader is used is not named. The newspapers in the pictures of ITNews are invented. Of the two
  torch apps of 2014 only ScreenLight is shown (owner's request). Subtitl'it went on for a few years and no longer exists,
  ITNews and ScreenLight are no longer on the store: the pages say so, and link nothing.
- **One folder per project** (owner's request, 2026-12-24): `projects/<id>/`, like `assets/images/<id>/`.
  Before, the pages were in the root as `jobgate-*.html` and `nite-*.html`; those addresses were never
  released, so there are no redirects. `index.html`, `privacy.html` and `404.html` stay in the root
  (GitHub Pages wants `404.html` there, and `privacy.html` is already public).
- **Common parts drawn by `layout.js`** (owner's request, 2026-12-25): before, bar, footer, version, notes and
  lists of pages were copied into every page by hand. A generator with a command to run was the alternative
  (as with Jekyll), but it would be a build step, easy to forget. Accepted trade-off: without JavaScript a page
  shows only the way back and the privacy link, besides its own content.
- **The title of the home page is only "Daniele Maddaluno"** (`<title>` and `og:title`; owner's
  request, 2026-12-24). The other pages keep "Page · Daniele Maddaluno".
- **This file is public, the private notes are in `CLAUDE.local.md`** (owner's request, 2026-12-24).
- **Empty types and contexts are hidden**: they appear by themselves when a project uses them.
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

As of 2026-12-31:

- **Ready, not released yet (2.2.0):** the pages of Vocabia and Chinastic, with the first videos of the site; the page of
  xlearno; the pages of CardReader, Subtitl'it, Arts, ScreenLight and ITNews; the new navigation, with the common parts in one place; Chinastic with its new logo, home page and mascot;
  Vocabia with its new logo and colours, all its pictures with the interface and its videos retaken; the links to
  xlearno.com, xlearno.com/vocabia and chinastic.com; phone pictures inside a phone; `run.sh` on port 8080, with videos that can be moved forward.
- **Latest release: 2.1.2.** Only this file and the version number changed.
- 2.1.1 brought fixes only: consent choices apply to all the open tabs, a malformed address
  (`/#%`) no longer breaks the filters, lighter greys brought to a readable contrast, `run.sh` answers only
  to this computer unless asked otherwise.
- 2.1.0 brought the JobGate, Nite and TraderBay pages, the image viewer and the LinkedIn link.
