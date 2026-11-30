# madx.it

Personal portfolio of Daniele Maddaluno, live at **<https://madx.it>**.

It collects my public work in a single list. A tag above each project shows its context:

- **Software**: developer tools, apps and platforms.
- **Education**: projects built for schools, teachers and students.
- **Trading**: tools and research for the financial markets.

Filters above the list show one context at a time, and each filter has its own link
(for example <https://madx.it/#education>).

## How it works

- Plain **HTML, CSS and JavaScript**, hosted on **GitHub Pages**. There is no backend, no build
  step and no framework. Jekyll is turned off by `.nojekyll`.
- The project list **updates automatically**. Each visitor's browser fetches the public
  repositories of [github.com/madxit](https://github.com/madxit) from the GitHub API and caches
  them for one hour. If GitHub can't be reached, the site shows a saved list instead.
- Titles, English descriptions and work that isn't on GitHub (for example websites) are set in
  [`assets/js/config.js`](assets/js/config.js).
- Light and dark themes follow the visitor's system setting.
- **Google Analytics 4** loads only after the visitor accepts the cookie banner, and only on
  `madx.it`, so local previews never send data. See [`privacy.html`](privacy.html).

## Run locally

```sh
./run.sh            # serves the site at http://localhost:3000 (needs python3)
./run.sh 8080       # or on another port
```

You can also open `index.html` directly in the browser: everything works without a server.

## Add or change a project

| I want to… | Do this |
|---|---|
| Show a new repository | Make it public under `madxit`. It appears tagged *Software*. |
| Tag it *Education* or *Trading* | Add the GitHub topic `education` or `trading` to the repository. |
| Hide a repository | Add the GitHub topic `portfolio-hide`, or set `hidden: true` in `config.js`. |
| Set an English title or description, tech tags or extra links | Add an entry under `repos` in `config.js`. |
| Show work without a public repository | Add an entry under `projects` in `config.js`. |
| Pin a project at the top | Set `featured: true` on its entry in `config.js`. |

## Project structure

```
index.html                Home page with the project list
privacy.html              Privacy and cookie notice
404.html                  "Page not found" page served by GitHub Pages
assets/css/style.css      Styles (light and dark theme)
assets/js/config.js       Portfolio content and settings
assets/js/main.js         Loads repositories from GitHub, renders the list and filters
assets/js/analytics.js    Cookie banner and Google Analytics
assets/images/            Avatar and icons
sitemap.xml, robots.txt   For search engines
CNAME                     Custom domain (madx.it)
```

## Deploy

Development happens on `develop`; releases are merged into `main`, which GitHub Pages publishes
from the repository root. Pushing to `main` updates the live site within a minute or two.

## Contact

[support@madx.it](mailto:support@madx.it)

## License

[Apache License 2.0](LICENSE)
