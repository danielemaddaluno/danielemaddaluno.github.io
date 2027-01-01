# madx.it

Personal portfolio of Daniele Maddaluno, live at **<https://madx.it>**.

> **Plain HTML, CSS and JavaScript only.** No backend, no build step, no package manager, no
> framework, no Jekyll. The site runs as-is on GitHub Pages, from a local server, or by simply
> opening `index.html` in a browser. Keep it that way: tests included.

It collects my public work in a single list. Two labels above each project say what it is and
what it relates to:

- **Type**: App, Tool, Library, Template or Course. Filters above the list show one type at a
  time, and each filter has its own link (for example <https://madx.it/#courses>).
- **Context**: **Tech**, **Education** (made for schools, teachers and students) or **Trading**.

## How it works

- Hosted on **GitHub Pages** from the `main` branch. `.nojekyll` turns Jekyll off, so files are
  served exactly as they are.
- The project list **updates automatically**. Each visitor's browser fetches from the GitHub API
  every public repository of [github.com/madxit](https://github.com/madxit), plus selected
  repositories of [github.com/danielemaddaluno](https://github.com/danielemaddaluno), and caches
  them for one hour. If GitHub can't be reached, the site shows a saved list instead.
- Titles, English descriptions, types, contexts and work that isn't on GitHub (for example
  websites) are set in [`assets/js/config.js`](assets/js/config.js).
- Bar, footer and links between the pages are written once, in
  [`assets/js/layout.js`](assets/js/layout.js), and drawn by the browser: change them there, there is
  nothing to regenerate. The version number is in `config.js` too.
- On the project pages a click on a picture opens it at full window size, with its caption; the
  arrows (or a swipe) go through all the pictures of the page.
- The animations of the Arts page are drawn live on a canvas by [`assets/js/arts.js`](assets/js/arts.js).
- Light and dark themes follow the visitor's system setting.
- **GDPR-friendly by design.** Google Analytics 4 loads only after the visitor clicks *Accept*
  in a small banner in the bottom-right corner (*Decline* and the × are just as easy), and only on
  `madx.it`, so local previews never send data. "Cookie settings" in the footer changes the choice
  at any time. [`privacy.html`](privacy.html) is the full privacy and cookie notice.

## Run locally

```sh
./run.sh            # serves the site at http://localhost:8080 (needs python3)
./run.sh 9000       # or on another port
./run.sh 8080 0.0.0.0   # also from a phone on the same network
```

You can also open `index.html` directly in the browser: everything works without a server.

## Tests

The tests are plain HTML and JavaScript too: a page that runs in any browser.

| How | What runs |
|---|---|
| `./run.sh`, then open <http://localhost:8080/tests/> | Everything |
| Open `tests/index.html` from disk | Everything except the page and integration checks, which need HTTP (shown as skipped) |
| `tests/run.sh` | Everything, headless in Chrome; prints the result and exits with 1 on failure |

They never call the GitHub API, and they check:

- **Config**: every project has a valid type and context, an English description and https
  links; field-name typos are caught; no email address other than `support@madx.it`.
- **Logic and rendering**: topics, defaults, hidden repos, sorting, filter links, the offline
  fallback, and that text coming from GitHub can't inject HTML.
- **Pages**: relative links only, `defer` scripts and no CDNs (so `file://` keeps working), the
  common parts only in `layout.js`, links that lead through every page of every project, and the sitemap, `robots.txt`, `CNAME` and `.nojekyll`.
- **Integration**: the real home page with fake data, including filters and analytics events
  (never sent outside `madx.it`), and the image viewer on the project pages.
- **Privacy**: the banner stays small in the bottom-right corner, the × counts as *Decline*,
  *Accept* and *Decline* look the same, the choice is remembered, "Cookie settings" withdraws it,
  and the privacy notice lists every cookie and storage key the code uses.

Run them before every release.

## Add or change a project

| I want to… | Do this |
|---|---|
| Show a new repository | Make it public under `madxit`. It appears as an *App* in *Tech*. |
| Show a repository from `danielemaddaluno` | Add `danielemaddaluno/<name>` to `github.repos` in `config.js`, with an entry under `repos`. |
| Set its type | Add the GitHub topic `app`, `tool`, `library`, `template` or `course`, or set `type` in `config.js`. |
| Set its context | Add the GitHub topic `education` or `trading`, or set `context` in `config.js`. |
| Hide a repository | Add the GitHub topic `portfolio-hide`, or set `hidden: true` in `config.js`. |
| Set an English title or description, tech tags or extra links | Add an entry under `repos` in `config.js`. |
| Show work without a public repository | Add an entry under `projects` in `config.js`. |
| Pin a project at the top | Set `featured: true` on its entry in `config.js`. |
| Add, rename or reorder the pages of a project | Edit `pages` of its entry in `config.js`: bar and next-page links follow. |
| Change the addresses where a project is online, or the note under its pages | Edit `sites` or `note` of its entry in `config.js`. |
| Change the version number or the contact address of every page | Edit `site` in `config.js`. |

Then run the tests.

## Project structure

```
index.html                Home page with the project list
projects/<name>/          Pages of a project (jobgate, xlearno, vocabia, chinastic, nite...): index.html is the overview,
                          the other files are its subpages
privacy.html              Privacy and cookie notice
404.html                  "Page not found" page served by GitHub Pages
assets/css/style.css      Styles (light and dark theme)
assets/js/config.js       Portfolio content and settings
assets/js/layout.js       Common parts of all the pages: bar, previous and next page, footer
assets/js/main.js         Loads repositories from GitHub, renders the list and filters
assets/js/gallery.js      Image viewer of the project pages
assets/js/dragon.js       The mascot at the top of the Chinastic page
assets/js/analytics.js    Cookie banner and Google Analytics
assets/images/            Avatar (avatar.tiff is the source), icons, project screenshots and phone frames
tests/                    Browser tests (index.html, harness.js, tests.js) and run.sh
sitemap.xml, robots.txt   For search engines
CNAME, .nojekyll          Custom domain (madx.it) and "no Jekyll" switch for GitHub Pages
CLAUDE.md                 Conventions, decisions and current status, for AI assistants and humans
```

## Deploy

Development happens on `develop`; releases are merged into `main` (git flow, tags named
`Release-x.y.z`), which GitHub Pages publishes from the repository root. Pushing to `main`
updates the live site within a minute or two.

## Contact

[support@madx.it](mailto:support@madx.it)

## License

[Apache License 2.0](LICENSE)

The frames of the Pixel phones (`assets/images/phones/pixel-*.webp`) come from Android Studio, © The Android Open
Source Project, Apache License 2.0; they were only resized.
