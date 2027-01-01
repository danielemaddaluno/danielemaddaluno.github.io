/*
 * Browser tests for madx.it. Open tests/index.html (file:// runs everything except the
 * HTTP suites) or, better, run ./run.sh and open http://localhost:8080/tests/.
 * Headless: tests/run.sh
 *
 * No network: the GitHub API is never called. Integration tests seed the same
 * localStorage cache the site uses, so the page renders known fake data.
 */
(() => {
    'use strict';

    const { test, assert, equal, waitFor } = window.T;
    const P = window.PORTFOLIO;
    const Core = window.PortfolioCore;
    const Layout = window.PortfolioLayout;

    const ALLOWED_EMAILS = ['support@madx.it'];
    const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    // Common Italian words that never appear in English text: a cheap "is this English?" check.
    const ITALIAN_RE = /\b(della|delle|degli|dello|nella|nelle|sono|questo|questa|anche|perché|però|corso di|con il|per il)\b/i;
    const PAGES = [
        'index.html',
        ...['index', 'access', 'students', 'companies', 'staff'].map((name) => `projects/jobgate/${name}.html`),
        'projects/xlearno/index.html',
        ...['index', 'play', 'places', 'technology'].map((name) => `projects/vocabia/${name}.html`),
        ...['index', 'watch-and-read', 'characters', 'words'].map((name) => `projects/chinastic/${name}.html`),
        ...['index', 'android', 'ios', 'backend', 'website', 'design'].map((name) => `projects/nite/${name}.html`),
        ...['index', 'backend', 'trading-desk', 'website'].map((name) => `projects/traderbay/${name}.html`),
        ...['subtitlit', 'cardreader', 'arts', 'screenlight', 'itnews'].map((name) => `projects/${name}/index.html`),
        'privacy.html', '404.html',
    ];
    // Path from the folder of a page to the root of the site: "" or "../../".
    const toRoot = (page) => '../'.repeat(page.split('/').length - 1);
    // A relative link of a page, as a path from the root of the site.
    const fromRoot = (page, url) => new URL(url, `https://madx.it/${page}`).href.replace('https://madx.it/', '');
    // The public address of a page: folders are served without "index.html".
    const publicUrl = (page) => `https://madx.it/${page.replace(/(^|\/)index\.html$/, '$1')}`;
    const REPO_KEYS = ['type', 'context', 'title', 'description', 'tech', 'links', 'homepage', 'featured', 'hidden'];
    const PROJECT_KEYS = ['id', 'type', 'context', 'title', 'description', 'tech', 'page', 'pages', 'sites', 'note', 'links', 'date', 'featured'];

    const fakeRepo = (fields) => ({
        name: 'zz-test',
        description: 'A test repository.',
        url: 'https://github.com/madxit/zz-test',
        homepage: null,
        language: 'Kotlin',
        stars: 0,
        topics: [],
        pushed: '2026-01-01T00:00:00Z',
        fork: false,
        ...fields,
    });

    function checkLinks(where, links) {
        assert(Array.isArray(links), `${where}: links must be an array`);
        links.forEach((link, i) => {
            assert(link && typeof link.label === 'string' && link.label.trim(), `${where}: link ${i} needs a label`);
            assert(/^https:\/\//.test(link.url || ''), `${where}: link "${link.label}" must be an https:// URL`);
        });
    }

    function checkEntry(where, entry, allowedKeys, required) {
        Object.keys(entry).forEach((key) => {
            assert(allowedKeys.includes(key), `${where}: unknown field "${key}" (typo?)`);
        });
        required.forEach((key) => assert(entry[key], `${where}: "${key}" is required`));
        if (entry.type !== undefined) assert(P.types[entry.type], `${where}: unknown type "${entry.type}"`);
        if (entry.context !== undefined) assert(P.contexts[entry.context], `${where}: unknown context "${entry.context}"`);
        if (entry.tech !== undefined) assert(Array.isArray(entry.tech), `${where}: tech must be an array`);
        if (entry.links !== undefined) checkLinks(where, entry.links);
        if (entry.description !== undefined) {
            assert(entry.description.length >= 40, `${where}: description is too short`);
            assert(!ITALIAN_RE.test(entry.description), `${where}: description looks Italian (site content is English)`);
        }
    }

    // ---------------------------------------------------------------- Config

    test('Config', 'config.js, layout.js and main.js are loaded', () => {
        assert(P, 'window.PORTFOLIO is missing');
        assert(Layout, 'window.PortfolioLayout is missing');
        assert(Core, 'window.PortfolioCore is missing');
    });

    test('Config', 'site: version as X.Y.Z, author and contact', () => {
        assert(/^\d+\.\d+\.\d+$/.test(P.site.version), `site.version "${P.site.version}" must be X.Y.Z`);
        equal([P.site.author, P.site.email], ['Daniele Maddaluno', 'support@madx.it']);
    });

    test('Config', 'types are complete and have unique, URL-safe filter links', () => {
        const ids = Object.keys(P.types);
        assert(ids.length > 0, 'no types');
        ids.forEach((id) => {
            const t = P.types[id];
            assert(t.title && t.label && t.description, `type "${id}" needs title, label and description`);
            assert(/^[a-z0-9-]+$/.test(Core.slugOf(id)), `type "${id}" gives a bad link: #${Core.slugOf(id)}`);
        });
        const slugs = ids.map(Core.slugOf);
        equal(new Set(slugs).size, slugs.length, 'filter links must be unique');
        assert(P.types[P.defaultType], `defaultType "${P.defaultType}" is not a type`);
    });

    test('Config', 'contexts are complete', () => {
        Object.entries(P.contexts).forEach(([id, c]) => {
            assert(c.title && c.description, `context "${id}" needs title and description`);
        });
        assert(P.contexts[P.defaultContext], `defaultContext "${P.defaultContext}" is not a context`);
    });

    test('Config', 'topic rules point to existing types and contexts', () => {
        Object.entries(P.topics).forEach(([topic, rule]) => {
            assert(rule.type || rule.context, `topic "${topic}" sets nothing`);
            if (rule.type) assert(P.types[rule.type], `topic "${topic}": unknown type "${rule.type}"`);
            if (rule.context) assert(P.contexts[rule.context], `topic "${topic}": unknown context "${rule.context}"`);
        });
        assert(P.hideTopic, 'hideTopic is missing');
    });

    test('Config', 'GitHub sources are well formed', () => {
        assert(Array.isArray(P.github.accounts) && P.github.accounts.length, 'github.accounts is empty');
        const names = (P.github.repos || []).map((full) => {
            assert(/^[\w.-]+\/[\w.-]+$/.test(full), `"${full}" must be "owner/name"`);
            return full.split('/')[1].toLowerCase();
        });
        equal(new Set(names).size, names.length, 'repository names in github.repos must be unique');
        assert(P.github.cacheMinutes > 0, 'cacheMinutes must be positive');
    });

    test('Config', 'every selected repo from other accounts has an English entry in repos', () => {
        (P.github.repos || []).forEach((full) => {
            const name = full.split('/')[1];
            const entry = P.repos[name];
            assert(entry, `"${full}" is listed in github.repos but has no entry in repos (needs an English description)`);
            assert(entry.description, `repos["${name}"] needs a description`);
        });
    });

    test('Config', 'repo overrides use known fields, valid values and https links', () => {
        const seen = new Set();
        Object.entries(P.repos).forEach(([name, entry]) => {
            assert(!seen.has(name.toLowerCase()), `repos["${name}"] is duplicated (names are case-insensitive)`);
            seen.add(name.toLowerCase());
            checkEntry(`repos["${name}"]`, entry, REPO_KEYS, []);
            if (entry.homepage !== undefined) {
                assert(entry.homepage === false || /^https:\/\//.test(entry.homepage),
                    `repos["${name}"]: homepage must be false or an https:// URL`);
            }
        });
    });

    test('Config', 'non-GitHub projects are complete and valid', () => {
        const ids = new Set();
        (P.projects || []).forEach((project, i) => {
            const where = `projects[${i}] (${project.id || '?'})`;
            checkEntry(where, project, PROJECT_KEYS, ['id', 'title', 'description', 'links']);
            assert(!ids.has(project.id), `${where}: duplicate id`);
            ids.add(project.id);
            assert(!P.repos[project.id], `${where}: id clashes with a repository name`);
            assert(project.page || project.links.length, `${where}: needs a page or at least one link`);
            if (project.page) {
                equal(project.page, `projects/${project.id}/index.html`, `${where}: page`);
                assert(PAGES.includes(project.page), `${where}: page "${project.page}" is not in PAGES`);
                assert(project.note, `${where}: a project with pages needs a note`);
                const folder = `projects/${project.id}/`;
                equal([project.page, ...(project.pages || []).map(({ file }) => folder + file)].sort(),
                    PAGES.filter((name) => name.startsWith(folder)).sort(), `${where}: pages must list every file of ${folder}`);
                (project.pages || []).forEach(({ file, title }) => assert(title, `${where}: ${file} needs a title`));
            }
            if (project.sites) {
                assert(project.page, `${where}: sites are shown on its pages`);
                checkLinks(where, project.sites);
            }
            assert(!Object.keys(P.types).some((id) => Core.slugOf(id) === project.id), `${where}: id is also the link of a filter`);
            if (project.date) assert(!Number.isNaN(Date.parse(project.date)), `${where}: date must be YYYY-MM-DD`);
        });
    });

    test('Config', 'no personal email addresses (public repository)', () => {
        const found = JSON.stringify(P).match(EMAIL_RE) || [];
        const extra = found.filter((e) => !ALLOWED_EMAILS.includes(e.toLowerCase()));
        equal(extra, [], 'unexpected email addresses in config.js');
    });

    // ---------------------------------------------------------------- Styles

    test('Styles', 'every context has a color in style.css', () => {
        const fixture = document.getElementById('fixture');
        const colorOf = (context) => {
            const span = document.createElement('span');
            span.className = 'tag';
            span.dataset.context = context;
            fixture.append(span);
            const color = getComputedStyle(span).color;
            span.remove();
            return color;
        };
        const fallback = colorOf('__none__');
        Object.keys(P.contexts).forEach((id) => {
            const token = getComputedStyle(document.documentElement).getPropertyValue(`--ctx-${id}`).trim();
            assert(token, `missing CSS token --ctx-${id} in :root`);
            assert(colorOf(id) !== fallback, `missing rule .tag[data-context="${id}"] in style.css`);
        });
    });

    // ---------------------------------------------------------------- Logic

    test('Logic', 'sources: every account fully, other owners only for the selected repos', () => {
        const sources = Core.sources();
        P.github.accounts.forEach((account) => {
            const s = sources.find((x) => x.owner === account);
            assert(s && s.names === null, `${account} should be fetched in full`);
        });
        (P.github.repos || []).forEach((full) => {
            const [owner, name] = full.split('/');
            const s = sources.find((x) => x.owner.toLowerCase() === owner.toLowerCase());
            assert(s, `owner ${owner} is not fetched`);
            if (s.names) assert(s.names.has(name.toLowerCase()), `${full} is not selected`);
        });
        equal(Core.sourceSignature(), JSON.stringify([P.github.accounts, P.github.repos || []]));
    });

    test('Logic', 'type and context come from topics, else from the defaults', () => {
        const tagged = Core.fromRepo(fakeRepo({ topics: ['library', 'education'] }));
        equal([tagged.type, tagged.context], ['library', 'education']);
        const plain = Core.fromRepo(fakeRepo({ topics: [] }));
        equal([plain.type, plain.context], [P.defaultType, P.defaultContext]);
        const unknown = Core.fromRepo(fakeRepo({ topics: ['something-else'] }));
        equal([unknown.type, unknown.context], [P.defaultType, P.defaultContext]);
    });

    test('Logic', 'config.js overrides beat GitHub topics and description', () => {
        const [name, entry] = Object.entries(P.repos).find(([, e]) => e.type && e.context && e.description);
        const project = Core.fromRepo(fakeRepo({ name, topics: ['trading', 'course'], description: 'From GitHub' }));
        equal([project.type, project.context, project.description], [entry.type, entry.context, entry.description]);
    });

    test('Logic', 'titles fall back to a readable version of the repo name', () => {
        equal(Core.fromRepo(fakeRepo({ name: 'my_cool-repo' })).title, 'My cool repo');
    });

    test('Logic', 'forks, hidden-topic repos and hidden overrides are not shown', () => {
        assert(Core.isVisible(fakeRepo({})), 'a normal repo should be visible');
        assert(!Core.isVisible(fakeRepo({ fork: true })), 'forks must be hidden');
        assert(!Core.isVisible(fakeRepo({ topics: [P.hideTopic] })), `topic ${P.hideTopic} must hide`);
        P.repos['zz-hidden-test'] = { hidden: true };
        try {
            assert(!Core.isVisible(fakeRepo({ name: 'zz-hidden-test' })), 'hidden: true must hide');
        } finally {
            delete P.repos['zz-hidden-test'];
        }
    });

    test('Logic', 'website links get a friendly label and can be replaced or hidden', () => {
        equal(Core.homepageLink(fakeRepo({ homepage: 'https://hub.docker.com/r/a/b' }), {}).label, 'Docker Hub');
        equal(Core.homepageLink(fakeRepo({ homepage: 'https://example.org' }), {}).label, 'Website');
        equal(Core.homepageLink(fakeRepo({ homepage: 'https://example.org' }), { homepage: false }), null);
        equal(Core.homepageLink(fakeRepo({ homepage: '' }), {}), null);
        equal(Core.homepageLink(fakeRepo({ homepage: 'not a url' }), {}), null);
        equal(Core.homepageLink(fakeRepo({}), { homepage: 'https://pypi.org/project/x' }).url, 'https://pypi.org/project/x');
    });

    test('Logic', 'sorting: featured first, then newest, undated last, then title', () => {
        const items = [
            { title: 'B old', date: '2020-01-01', featured: false },
            { title: 'Undated', date: null, featured: false },
            { title: 'Pinned', date: null, featured: true },
            { title: 'New', date: '2026-01-01', featured: false },
            { title: 'A old', date: '2020-01-01', featured: false },
        ];
        equal(items.sort(Core.byRelevance).map((i) => i.title), ['Pinned', 'New', 'A old', 'B old', 'Undated']);
    });

    test('Logic', 'filter links: #<plural> selects a type, anything else shows all', () => {
        const [first, second] = Object.keys(P.types);
        const counts = { [first]: 2 };
        equal(Core.filterFromHash(counts, `#${Core.slugOf(first)}`), first);
        equal(Core.filterFromHash(counts, `#${Core.slugOf(first).toUpperCase()}`), first);
        equal(Core.filterFromHash(counts, `#${Core.slugOf(second)}`), 'all', 'a type without projects');
        equal(Core.filterFromHash(counts, ''), 'all');
        equal(Core.filterFromHash(counts, '#nope'), 'all');
    });

    test('Logic', 'offline fallback lists every override with the right owner', () => {
        const fallback = Core.fallbackRepos();
        equal(fallback.length, Object.keys(P.repos).length);
        const owners = Object.fromEntries((P.github.repos || []).map((f) => [f.split('/')[1], f.split('/')[0]]));
        fallback.forEach((repo) => {
            const owner = owners[repo.name] || P.github.accounts[0];
            equal(repo.url, `https://github.com/${owner}/${repo.name}`);
        });
        const projects = Core.buildProjects(null);
        const hidden = Object.values(P.repos).filter((e) => e.hidden).length;
        equal(projects.length, fallback.length - hidden + (P.projects || []).length, 'fallback list size');
    });

    // ---------------------------------------------------------------- Rendering

    test('Logic', 'mascot: it starts out of the window and ends exactly on the logo', () => {
        const { LOGO, journey } = window.LittleDragon;
        const left = -2000;
        const trip = journey(left);
        assert(trip.length < 5, `the journey is short: ${trip.length} s`);
        const xs = [...trip.frame(0).body.matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
        assert(Math.max(...xs) <= left, `at the start nothing is seen: ${Math.max(...xs)}`);
        const end = trip.frame(trip.length);
        equal(end.tile, { opacity: 1, scale: 1 }, 'the logo is there');
        equal(end.scale, [1, 1]);
        equal(end.food, [0, 0], 'the two characters are eaten');
        assert(end.facets.every(({ opacity }) => opacity === 0), 'the crystal is over');
        equal(end.eyes.map((eye) => /translate\((.+?)\)/.exec(eye)[1]), ['274.0 170.0', '342.0 170.0'], 'the eyes are the ones of the logo');
        assert(LOGO.body.startsWith('M128 138'), 'the C of the logo');
    });

    test('Rendering', 'a project shows its context tag, type label, date and safe links', () => {
        const project = Core.fromRepo(fakeRepo({ topics: ['course', 'education'], homepage: 'https://example.org' }));
        const node = Core.renderProject(project);
        equal(node.dataset.type, 'course');
        equal(node.querySelector('.tag').dataset.context, 'education');
        equal(node.querySelector('.tag').textContent, P.contexts.education.title);
        equal(node.querySelector('.kind').textContent, P.types.course.label);
        assert(node.querySelector('time.date'), 'date is missing');
        const links = [...node.querySelectorAll('a')];
        assert(links.length >= 3, 'expected title, Source and Website links');
        links.forEach((a) => {
            equal(a.target, '_blank', `${a.textContent} target`);
            assert(a.rel.includes('noopener'), `${a.textContent} needs rel=noopener`);
            equal([a.dataset.project, a.dataset.category], ['zz-test', 'course'], `${a.textContent} analytics data`);
        });
    });

    test('Rendering', 'text from GitHub is never interpreted as HTML', () => {
        const evil = '<img src=x onerror="window.__xss=1"><b>bold</b>';
        const node = Core.renderProject(Core.fromRepo(fakeRepo({ name: 'zz-xss', description: evil })));
        const desc = node.querySelector('.desc');
        equal(desc.children.length, 0, 'no elements inside the description');
        equal(desc.textContent, evil);
        assert(!window.__xss, 'script ran');
    });

    test('Rendering', 'links that are not http(s) are dropped', () => {
        const project = Core.fromManual({
            id: 'zz-manual', title: 'Manual', description: 'x', type: 'app', context: 'tech',
            links: [{ label: 'Bad', url: 'javascript:alert(1)' }, { label: 'Good', url: 'https://example.org' }],
        });
        const labels = [...Core.renderProject(project).querySelectorAll('.links a')].map((a) => a.textContent);
        equal(labels, ['Good']);
    });

    test('Rendering', 'a project with its own page links to it first, in the same tab', () => {
        const project = Core.fromManual({
            id: 'zz-paged', title: 'Paged', description: 'x', type: 'app', context: 'tech',
            page: 'projects/zz-paged/index.html', links: [{ label: 'Site', url: 'https://example.org' }],
        });
        const links = [...Core.renderProject(project).querySelectorAll('a')];
        equal(links.map((a) => a.getAttribute('href')), ['projects/zz-paged/index.html', 'projects/zz-paged/index.html', 'https://example.org']);
        equal(links.map((a) => a.target), ['', '', '_blank'], 'only other sites open in a new tab');
        equal(links.map((a) => a.dataset.link), ['title', 'learn more', 'site'], 'analytics data');
    });

    test('Rendering', 'filters: only types with projects, counted, in config order; filtering hides the rest', () => {
        const [a, b, c] = Object.keys(P.types);
        const projects = [
            Core.fromRepo(fakeRepo({ name: 'zz-1', topics: [c] })),
            Core.fromRepo(fakeRepo({ name: 'zz-2', topics: [a] })),
            Core.fromRepo(fakeRepo({ name: 'zz-3', topics: [a] })),
        ];
        const fixture = document.getElementById('fixture');
        const list = document.createElement('div');
        const filters = document.createElement('nav');
        fixture.append(filters, list);
        try {
            projects.forEach((p) => list.append(Core.renderProject(p)));
            Core.renderFilters(filters, { [a]: 2, [c]: 1 }, 3);
            const buttons = [...filters.querySelectorAll('button')];
            equal(buttons.map((x) => x.dataset.filter), ['all', a, c], `no button for "${b}" (no projects)`);
            equal(buttons.map((x) => x.querySelector('.count').textContent), ['3', '2', '1']);

            Core.applyFilter(list, filters, a);
            equal([...list.querySelectorAll('.item')].map((x) => x.hidden), [true, false, false]);
            equal(buttons.map((x) => x.getAttribute('aria-pressed')), ['false', 'true', 'false']);

            Core.applyFilter(list, filters, 'all');
            equal([...list.querySelectorAll('.item')].filter((x) => x.hidden).length, 0);
        } finally {
            list.remove();
            filters.remove();
        }
    });

    // ---------------------------------------------------------------- Pages (HTTP)

    async function fetchText(path) {
        const res = await fetch(`../${path}`, { cache: 'no-store' });
        assert(res.ok, `${path}: HTTP ${res.status}`);
        return res.text();
    }

    async function fetchPage(path) {
        return new DOMParser().parseFromString(await fetchText(path), 'text/html');
    }

    test('Pages', 'every page follows the static-site rules', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            equal(doc.documentElement.lang, 'en', `${page} lang`);
            assert(doc.title.trim(), `${page}: missing <title>`);
            assert(doc.querySelector('meta[name="viewport"]'), `${page}: missing viewport meta`);
            assert(doc.querySelector(`link[rel="stylesheet"][href="${toRoot(page)}assets/css/style.css"]`), `${page}: missing style.css`);
            equal([...doc.querySelectorAll('script[src]')].map((s) => s.getAttribute('src').replace(`${toRoot(page)}assets/js/`, '')).slice(0, 3),
                ['analytics.js', 'config.js', 'layout.js'], `${page}: first scripts`);

            doc.querySelectorAll('script[src]').forEach((s) => {
                const src = s.getAttribute('src');
                assert(s.hasAttribute('defer'), `${page}: ${src} must be defer`);
                assert(s.type !== 'module', `${page}: ${src} must not be a module (breaks file://)`);
                assert(!/^(https?:)?\/\//.test(src), `${page}: external script ${src} (no CDNs)`);
            });
            doc.querySelectorAll('link[rel="stylesheet"]').forEach((l) => {
                assert(!/^(https?:)?\/\//.test(l.getAttribute('href')), `${page}: external stylesheet (no CDNs or web fonts)`);
            });
            doc.querySelectorAll('[href], [src]').forEach((n) => {
                if (n.tagName === 'BASE') return;
                const url = n.getAttribute('href') || n.getAttribute('src');
                assert(!/^\/(?!\/)/.test(url), `${page}: root-absolute link "${url}" (use relative links)`);
            });
            doc.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
                equal(a.getAttribute('href'), 'mailto:support@madx.it', `${page}: contact address`);
            });
        }
    }, { http: true });

    test('Pages', 'links between pages work, also from disk: they name an existing file, never a folder', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            [...doc.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))
                .filter((href) => !/^(https?:|mailto:|#)/.test(href) && !/\.(webp|jpg|png)$/.test(href))
                .forEach((href) => {
                    const target = fromRoot(page, href).replace(/#.*$/, '');
                    assert(PAGES.includes(target), `${page}: "${href}" leads to "${target}", which is not a page`);
                });
        }
    }, { http: true });

    test('Pages', 'the home page has the list, the filters and the scripts in the right order', async () => {
        const doc = await fetchPage('index.html');
        assert(doc.querySelector('[data-projects]'), 'missing [data-projects]');
        assert(doc.querySelector('[data-filters]'), 'missing [data-filters]');
        const scripts = [...doc.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));
        equal(scripts, ['analytics', 'config', 'layout', 'main'].map((name) => `assets/js/${name}.js`));
        equal(doc.querySelector('link[rel="canonical"]').href, 'https://madx.it/');
        equal(doc.title, 'Daniele Maddaluno', 'the home title is only the name');
        equal(doc.querySelector('meta[property="og:title"]').content, doc.title, 'og:title');
    }, { http: true });

    test('Pages', 'every picture in a figure opens in the image viewer', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            const pictures = [...doc.querySelectorAll('main figure img')];
            if (!pictures.length) continue;
            assert(doc.querySelector(`script[src="${toRoot(page)}assets/js/gallery.js"]`), `${page}: missing gallery.js`);
            pictures.forEach((img) => {
                const src = img.getAttribute('src');
                const link = img.closest('a');
                assert(link && link.getAttribute('href') === src, `${page}: ${src} must be a link to its own file`);
            });
        }
    }, { http: true });

    test('Pages', 'phone screens are shown inside a phone, and their size is the one of its screen', async () => {
        const css = await fetchText('assets/css/style.css');
        const kinds = {};
        for (const [, kind, rules] of css.matchAll(/\[data-phone="(\w+)"\] \{([^}]+)\}/g)) {
            const value = (name) => Number(rules.match(new RegExp(`--${name}: (\\d+);`))[1]);
            const frame = css.match(new RegExp(`\\[data-phone="${kind}"\\]::after \\{ background-image: url\\("\\.\\./([^"]+)"\\)`));
            assert(frame, `${kind}: no frame`);
            assert((await fetch(`../assets/${frame[1]}`, { method: 'HEAD', cache: 'no-store' })).ok, `${kind}: ${frame[1]} is missing`);
            kinds[kind] = value('width') / value('height');
        }
        equal(Object.keys(kinds), ['android', 'ios', 'web']);
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            doc.querySelectorAll('[data-phone]').forEach((phone) => assert(kinds[phone.dataset.phone], `${page}: unknown phone "${phone.dataset.phone}"`));
            doc.querySelectorAll('main img').forEach((img) => {
                const shape = img.getAttribute('width') / img.getAttribute('height');
                const phone = img.closest('[data-phone]');
                const src = img.getAttribute('src');
                equal(Boolean(phone), shape < 0.55, `${page}: ${src} in a phone`);
                if (phone) assert(Math.abs(shape - kinds[phone.dataset.phone]) < 0.002, `${page}: ${src} does not fill the screen of "${phone.dataset.phone}"`);
            });
        }
    }, { http: true });

    test('Pages', 'videos: small files of this site, started only by the visitor, silent unless they say so', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            for (const video of doc.querySelectorAll('video')) {
                const src = video.querySelector('source').getAttribute('src');
                const where = `${page}: ${src}`;
                assert(video.controls && video.hasAttribute('playsinline'), `${where} needs controls and playsinline`);
                const sound = video.hasAttribute('data-sound');
                equal(video.hasAttribute('muted'), !sound, `${where} is muted, or has data-sound`);
                if (sound) assert(/voice|sound/i.test(video.closest('figure').querySelector('figcaption').textContent), `${where}: the caption must announce the sound`);
                assert(!video.autoplay && video.getAttribute('preload') === 'none', `${where} must wait for the visitor`);
                assert(video.hasAttribute('width') && video.hasAttribute('height'), `${where} needs width and height`);
                assert((video.getAttribute('aria-label') || '').trim(), `${where} needs an aria-label`);
                assert(video.closest('figure').querySelector('figcaption'), `${where} needs a caption`);
                for (const file of [src, video.getAttribute('poster')]) {
                    assert(file.startsWith('../../assets/images/'), `${page}: ${file} must be in assets/images`);
                    const res = await fetch(`../${fromRoot(page, file)}`, { method: 'HEAD', cache: 'no-store' });
                    assert(res.ok, `${page}: ${file} is missing`);
                    assert(Number(res.headers.get('content-length')) < 3 * 1024 * 1024, `${page}: ${file} is over 3 MB`);
                }
            }
        }
    }, { http: true });

    test('Pages', 'videos: the server can send a part of the file, or one could not jump ahead', async () => {
        const res = await fetch('../assets/images/cardreader/scan.mp4', { headers: { Range: 'bytes=1000-1099' }, cache: 'no-store' });
        equal(res.status, 206, 'status');
        equal((await res.arrayBuffer()).byteLength, 100, 'bytes received');
        assert(/^bytes 1000-1099\/\d+$/.test(res.headers.get('content-range')), 'content-range');
    }, { http: true });

    test('Pages', 'animations: each one is known to arts.js, moves, and lies on a picture', async () => {
        const used = [];
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            const arts = [...doc.querySelectorAll('[data-art]')];
            equal(Boolean(doc.querySelector('script[src$="/arts.js"]')), arts.length > 0, `${page}: arts.js`);
            arts.forEach((art) => {
                assert(art.querySelector('img[alt]'), `${page}: ${art.dataset.art} needs its picture`);
                used.push(art.dataset.art);
            });
        }
        equal(used.sort(), [...window.PortfolioArts.names].sort(), 'animations of the page and of arts.js');
        const canvas = document.createElement('canvas');
        canvas.width = 80;
        canvas.height = 80;
        window.PortfolioArts.names.forEach((name) => {
            const shots = [1, 2.2].map((seconds) => {
                window.PortfolioArts.draw(name, canvas, seconds);
                return canvas.toDataURL();
            });
            assert(shots[0] !== shots[1], `${name} does not move`);
        });
    }, { http: true });

    test('Pages', 'mascot: the finished logo is in the page, above the title, and the script only where it is', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            const mascot = doc.querySelector('[data-dragon]');
            equal(Boolean(mascot), page === 'projects/chinastic/index.html', `${page}: mascot`);
            equal(Boolean(doc.querySelector('script[src$="/dragon.js"]')), Boolean(mascot), `${page}: dragon.js`);
            if (!mascot) continue;
            equal(mascot.nextElementSibling.tagName, 'H1', 'right above the title');
            assert(mascot.getAttribute('aria-label').includes('Little C Dragon'), 'the mascot has a text for screen readers');
            assert(mascot.innerHTML.includes(window.LittleDragon.LOGO.body), 'the drawing is the one the dragon ends on');
            assert(mascot.querySelector('.mascot-eyes'), 'the eyes that blink');
        }
    }, { http: true });

    test('Pages', 'logos: xlearno and its tools show theirs above the title, with a text and eyes that blink', async () => {
        const withLogo = ['xlearno', 'vocabia', 'chinastic'].map((id) => `projects/${id}/index.html`);
        for (const page of PAGES) {
            const logos = (await fetchPage(page)).querySelectorAll('.mascot');
            equal(logos.length, withLogo.includes(page) ? 1 : 0, `${page}: logos`);
            logos.forEach((logo) => {
                equal(logo.nextElementSibling.tagName, 'H1', `${page}: the logo is right above the title`);
                equal(logo.getAttribute('role'), 'img', `${page}: role of the logo`);
                assert(logo.getAttribute('aria-label').includes(page.split('/')[1].slice(1)), `${page}: the logo needs a text with the name`);
                equal(logo.querySelectorAll('.mascot-eyes').length, 1, `${page}: eyes`);
                equal(logo.classList.contains('mascot-blink'), !logo.hasAttribute('data-dragon'), `${page}: dragon.js already makes its mascot blink`);
            });
        }
    }, { http: true });

    test('Pages', 'project pages: in the sitemap, link home, screenshots exist with size and alt text', async () => {
        const sitemap = await fetchText('sitemap.xml');
        // The page of each project (projects/nite/index.html), plus its subpages in the same folder.
        const projectPages = (P.projects || []).filter((p) => p.page).flatMap(({ id, page }) => [
            { id, page },
            ...PAGES.filter((name) => name !== page && name.startsWith(page.replace('index.html', ''))).map((name) => ({ id, page: name, parent: page })),
        ]);
        for (const { id, page, parent } of projectPages) {
            assert(sitemap.includes(`<loc>${publicUrl(page)}</loc>`), `${page}: missing from sitemap.xml`);
            const doc = await fetchPage(page);
            equal(doc.querySelector('link[rel="canonical"]').href, publicUrl(page));
            equal(doc.querySelector('meta[property="og:url"]').content, publicUrl(page), `${page}: og:url`);
            if (parent) assert((await fetchPage(parent)).querySelector(`main a[href="${page.split('/').pop()}"]`), `${parent}: must link ${page}`);
            const { sites } = P.projects.find((project) => project.id === id);
            equal(doc.querySelectorAll('[data-sites]').length, sites ? 1 : 0, `${page}: place for the links to the live sites`);
            assert(doc.querySelector('.nite-note').textContent.trim() || doc.querySelector('.nite-note [data-note]'), `${page}: needs a note`);
            for (const img of doc.querySelectorAll('main img')) {
                const src = img.getAttribute('src');
                assert(img.alt.trim(), `${page}: ${src} needs alt text`);
                assert(img.hasAttribute('width') && img.hasAttribute('height'), `${page}: ${src} needs width and height`);
                const res = await fetch(`../${fromRoot(page, src)}`, { cache: 'no-store' });
                assert(res.ok, `${page}: ${src} is missing`);
            }
            assert(!ITALIAN_RE.test(doc.querySelector('main').textContent), `${page}: text looks Italian`);
        }
    }, { http: true });

    test('Pages', 'the common parts are written once: pages only hold their places, with a link that works without JavaScript', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            const only = (selector, href, text) => {
                const place = doc.querySelector(selector);
                assert(place, `${page}: missing ${selector}`);
                equal([...place.querySelectorAll('*')].filter((n) => n.tagName !== 'P').map((n) => [n.tagName, n.getAttribute('href'), n.textContent]),
                    [['A', toRoot(page) + href, text]], `${page}: ${selector} is filled by layout.js`);
            };
            only('footer.footer[data-footer]', 'privacy.html', 'Privacy');
            if (page === 'index.html' || page === '404.html') assert(!doc.querySelector('[data-bar]'), `${page}: no bar here`);
            else only('body > header.bar[data-bar]', 'index.html', 'Projects');
        }
    }, { http: true });

    test('Layout', 'every address of a page is recognised: with or without index.html, .html, #place', () => {
        const paths = (list) => list.map((path) => Layout.pathOf(Layout.urlOf(path)));
        equal(paths(['', 'index.html', 'index.html#apps', '?x=1']), Array(4).fill('index.html'));
        equal(paths(['projects/nite/', 'projects/nite/index.html#main']), Array(2).fill('projects/nite/index.html'));
        equal(paths(['projects/nite/ios', 'projects/nite/ios.html']), Array(2).fill('projects/nite/ios.html'));
        equal(Layout.pathOf('https://example.org/projects/nite/ios.html'), null);
    });

    test('Layout', 'previous and next lead through every page of every project, and back to the list at both ends', () => {
        const withPages = P.projects.filter((p) => p.page);
        const all = withPages.flatMap((p) => Layout.pagesOf(p).map((page) => page.path));
        equal([...all].sort(), PAGES.filter((page) => page.startsWith('projects/')).sort(), 'pages of the projects');
        const walked = [all[0]];
        while (Layout.neighbours(walked.at(-1)).next.path in Object.fromEntries(all.map((p) => [p, 1])) && walked.length <= all.length) {
            walked.push(Layout.neighbours(walked.at(-1)).next.path);
        }
        equal(walked, all, 'Next goes through all of them, in order');
        equal(Layout.neighbours(all.at(-1)).next.path, `index.html#${withPages.at(-1).id}`);
        withPages.forEach((project) => {
            const pages = Layout.pagesOf(project).map((page) => page.path);
            equal(Layout.neighbours(pages[0]).previous.path, `index.html#${project.id}`, `${project.id}: from the overview back to the list`);
            pages.slice(1).forEach((page, i) => equal(Layout.neighbours(page).previous.path, pages[i], `${page}: previous`));
        });
    });

    test('Layout', 'every page gets bar, links to the other pages, sites, note and footer', async () => {
        for (const page of PAGES) {
            const doc = await fetchPage(page);
            Layout.fill(doc, page);
            const project = Layout.projectOf(page);
            const hrefs = (selector) => [...doc.querySelectorAll(selector)].map((a) => a.getAttribute('href'));
            const text = (selector) => doc.querySelector(selector).textContent;

            equal(text('footer [data-version]'), `v${P.site.version}`, `${page}: version`);
            equal(hrefs('footer a'), [Layout.urlOf('index.html'), 'mailto:support@madx.it', Layout.urlOf('privacy.html')], `${page}: footer`);
            assert(doc.querySelector('footer button[data-consent-open]'), `${page}: footer needs the Cookie settings button`);
            if (doc.querySelector('[data-bar]')) {
                equal(hrefs('.bar-back'), [Layout.urlOf(`index.html${project ? `#${project.id}` : ''}`)], `${page}: way back`);
                equal(hrefs('.bar-home'), [Layout.urlOf('index.html')], `${page}: home`);
                equal(hrefs('.skip'), ['#main'], `${page}: skip link`);
                assert(doc.querySelector('main#main'), `${page}: where the skip link leads`);
            }
            if (!project) continue;
            equal(hrefs('.bar-pages a'), Layout.pagesOf(project).map((p) => Layout.urlOf(p.path)), `${page}: pages in the bar`);
            equal(hrefs('.bar-pages [aria-current="page"]'), [Layout.urlOf(page)], `${page}: current page`);
            equal(doc.querySelectorAll('main > .pager:last-child a').length, 2, `${page}: previous and next`);
            doc.querySelectorAll('[data-note]').forEach((note) => equal(note.textContent, project.note, `${page}: note`));
            equal(hrefs('[data-sites] a'), (project.sites || []).map((site) => site.url), `${page}: live sites`);
            doc.querySelectorAll('[data-sites] a').forEach((a) => {
                equal([a.dataset.project, a.dataset.category, a.target, a.rel], [project.id, project.type, '_blank', 'noopener'], `${page}: ${a.textContent}`);
                assert(a.dataset.link, `${page}: ${a.textContent} analytics data`);
            });
            assert(!ITALIAN_RE.test(project.note), `${project.id}: note looks Italian`);
        }
    }, { http: true });

    test('Pages', 'GitHub Pages files: sitemap pages exist, robots, CNAME, .nojekyll', async () => {
        const sitemap = await fetchText('sitemap.xml');
        const locs = [...sitemap.matchAll(/<loc>https:\/\/madx\.it\/([^<]*)<\/loc>/g)].map((m) => m[1] || 'index.html');
        assert(locs.length, 'sitemap.xml lists no pages');
        for (const path of locs) await fetchText(path);
        assert((await fetchText('robots.txt')).includes('Sitemap: https://madx.it/sitemap.xml'), 'robots.txt must point to the sitemap');
        equal((await fetchText('CNAME')).trim(), 'madx.it');
        await fetchText('.nojekyll');
    }, { http: true });

    test('Pages', 'style.css has no comment closed too early (it would cancel the next rule)', async () => {
        const rest = (await fetchText('assets/css/style.css')).replace(/\/\*[\s\S]*?\*\//g, '');
        const at = rest.indexOf('*/');
        assert(at < 0, `stray "*/" after: ${rest.slice(Math.max(0, at - 80), at).trim()}`);
    }, { http: true });

    test('Styles', 'secondary text is readable: at least 4.5:1 on the background, light and dark', async () => {
        const css = await fetchText('assets/css/style.css');
        const blocks = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => m[1]).slice(0, 2);
        equal(blocks.length, 2, 'light and dark tokens');
        const luminance = (hex) => {
            const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
            const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
                .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        blocks.forEach((block, i) => {
            const token = (name) => luminance(new RegExp(`--${name}:\\s*(#[0-9a-f]{3,6})`, 'i').exec(block)[1]);
            ['text', 'muted', 'faint'].forEach((name) => {
                const [low, high] = [token(name), token('bg')].sort((a, b) => a - b);
                const ratio = (high + 0.05) / (low + 0.05);
                assert(ratio >= 4.5, `--${name}, ${i ? 'dark' : 'light'}: contrast ${ratio.toFixed(2)}`);
            });
        });
    }, { http: true });

    test('Pages', 'the privacy notice lists exactly the storage the code uses', async () => {
        const privacy = await fetchText('privacy.html');
        const analytics = await fetchText('assets/js/analytics.js');
        const consentKey = /CONSENT_KEY = '([^']+)'/.exec(analytics)[1];
        const gaId = /GA_ID = 'G-([A-Z0-9]+)'/.exec(analytics)[1];
        equal(consentKey, CONSENT_KEY, 'tests and analytics.js disagree on the consent key');
        [consentKey, Core.CACHE_KEY, '_ga', `_ga_${gaId}`].forEach((name) => {
            assert(privacy.includes(`<code>${name}</code>`), `privacy.html must list ${name}`);
        });
        ['13 months', '14 months', '6 months', 'Garante', 'withdraw your consent', 'Data Privacy Framework']
            .forEach((text) => assert(privacy.includes(text), `privacy.html should mention "${text}"`));
    }, { http: true });

    test('Pages', 'no personal email addresses in pages and scripts', async () => {
        const files = PAGES.concat(['assets/js/config.js', 'assets/js/layout.js', 'assets/js/main.js', 'assets/js/analytics.js', 'assets/js/gallery.js', 'assets/js/dragon.js', 'assets/js/arts.js', 'README.md', 'CLAUDE.md']);
        for (const file of files) {
            const found = (await fetchText(file)).match(EMAIL_RE) || [];
            const extra = found.filter((e) => !ALLOWED_EMAILS.includes(e.toLowerCase()));
            equal(extra, [], `${file}: unexpected email addresses`);
        }
    }, { http: true });

    // ---------------------------------------------------------------- Integration (HTTP)

    const CONSENT_KEY = 'madx:consent:v1';

    const FAKE_REPOS = [
        fakeRepo({ name: 'zz-app', pushed: '2026-03-01T00:00:00Z', stars: 3 }),
        fakeRepo({ name: 'zz-lib', topics: ['library'], pushed: '2025-03-01T00:00:00Z' }),
        fakeRepo({ name: 'zz-course', topics: ['course', 'education'], pushed: '2024-03-01T00:00:00Z' }),
        fakeRepo({ name: 'zz-fork', fork: true }),
        fakeRepo({ name: 'zz-hidden', topics: [P.hideTopic] }),
    ];

    async function withSite({ hash = '', consent = null }, fn) {
        const saved = { repos: localStorage.getItem(Core.CACHE_KEY), consent: localStorage.getItem(CONSENT_KEY) };
        localStorage.setItem(Core.CACHE_KEY, JSON.stringify({
            signature: Core.sourceSignature(), time: Date.now(), repos: FAKE_REPOS,
        }));
        if (consent) localStorage.setItem(CONSENT_KEY, JSON.stringify({ value: consent, time: Date.now() }));
        else localStorage.removeItem(CONSENT_KEY);

        const frame = document.createElement('iframe');
        frame.className = 'site';
        const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
        frame.src = `../index.html${hash}`;
        document.getElementById('fixture').append(frame);
        try {
            await loaded;
            const win = frame.contentWindow;
            const doc = frame.contentDocument;
            const events = [];
            win.console.info = (message, params) => {
                const name = /^\[analytics\] (\w+)/.exec(String(message));
                if (name) events.push({ name: name[1], params });
            };
            win.addEventListener('click', (e) => e.preventDefault()); // keep links from opening
            await waitFor(() => doc.querySelector('.item'), 'the project list');
            await fn({ frame, win, doc, events });
        } finally {
            frame.remove();
            ['repos', 'consent'].forEach((k) => {
                const key = k === 'repos' ? Core.CACHE_KEY : CONSENT_KEY;
                if (saved[k] === null) localStorage.removeItem(key);
                else localStorage.setItem(key, saved[k]);
            });
        }
    }

    const visibleTitles = (doc) => [...doc.querySelectorAll('.item')].filter((x) => !x.hidden)
        .map((x) => x.querySelector('.title').textContent);

    test('Integration', 'the home page lists repos and projects and filters them', async () => {
        await withSite({ consent: 'granted' }, async ({ win, doc, events }) => {
            const expected = 3 + (P.projects || []).length; // zz-app, zz-lib, zz-course + non-GitHub work
            equal(doc.querySelectorAll('.item').length, expected, 'forks and hidden repos excluded');

            const libraries = doc.querySelector('button[data-filter="library"]');
            assert(libraries, 'Libraries filter missing');
            libraries.click();
            equal(win.location.hash, `#${Core.slugOf('library')}`);
            equal(visibleTitles(doc), ['Zz lib']);
            equal(events.at(-1), { name: 'project_filter', params: { category: 'library' } });

            doc.querySelector('.item:not([hidden]) .title a').click();
            equal(events.at(-1), { name: 'project_click', params: { project: 'zz-lib', category: 'library', link_type: 'title' } });

            doc.querySelector('a[href^="mailto:"]').click();
            equal(events.at(-1), { name: 'contact_click', params: { method: 'email' } });

            const linkedin = doc.querySelector('.social a[data-contact="linkedin"]');
            assert(linkedin && linkedin.href === 'https://www.linkedin.com/in/maddaluno/', 'LinkedIn link missing');
            linkedin.click();
            equal(events.at(-1), { name: 'contact_click', params: { method: 'linkedin' } });

            const banner = doc.querySelector('.consent');
            assert(!banner || banner.hidden, 'banner must stay hidden after consent');
            assert(!doc.querySelector('script[src*="googletagmanager"]'), 'Google Analytics must not load outside madx.it');
        });
    }, { http: true, live: true });

    test('Integration', 'a filter link opens the list already filtered', async () => {
        await withSite({ hash: `#${Core.slugOf('course')}`, consent: 'denied' }, async ({ doc }) => {
            equal(visibleTitles(doc), ['Zz course']);
            equal(doc.querySelector('button[data-filter="course"]').getAttribute('aria-pressed'), 'true');
        });
    }, { http: true, live: true });

    test('Integration', 'coming back from a project shows it in the list, and the filters stay in view', async () => {
        const project = P.projects.find((p) => p.page && !p.featured);
        await withSite({ hash: `#${project.id}`, consent: 'denied' }, async ({ win, doc }) => {
            const item = doc.getElementById(project.id);
            await waitFor(() => item.classList.contains('found'), 'the project to be marked');
            const box = item.getBoundingClientRect();
            const filters = doc.querySelector('.filters').getBoundingClientRect();
            assert(box.top >= filters.bottom && box.bottom <= win.innerHeight, `the project is in view (${Math.round(box.top)}-${Math.round(box.bottom)}px)`);
            equal(win.location.hash, '', 'the address is clean: from here on the browser keeps the position');
            equal(doc.querySelector('button[aria-pressed="true"]').dataset.filter, 'all');

            win.scrollTo(0, doc.documentElement.scrollHeight);
            equal(Math.round(doc.querySelector('.filters').getBoundingClientRect().top), 0, 'filters in view at the end of the list');
            doc.querySelector('button[data-filter="app"]').click();
            const first = doc.querySelector('.item:not([hidden])').getBoundingClientRect().top;
            assert(first > 0 && first < win.innerHeight / 2, `a new filter starts from its first project (${Math.round(first)}px)`);
        });
    }, { http: true, live: true });

    test('Integration', 'a malformed address such as #% shows everything and the filters keep working', async () => {
        await withSite({ hash: '#%' }, async ({ doc }) => {
            const all = visibleTitles(doc).length;
            const libraries = await waitFor(() => doc.querySelector('button[data-filter="library"]'), 'the filters');
            equal(doc.querySelector('button[data-filter][aria-pressed="true"]').dataset.filter, 'all');
            libraries.click();
            await waitFor(() => visibleTitles(doc).length < all, 'the filter to work');
            equal(visibleTitles(doc), ['Zz lib']);
        });
    }, { http: true });

    test('Integration', 'consent withdrawn or given in another tab applies here at once', async () => {
        await withSite({ consent: 'granted' }, async ({ win, doc, events }) => {
            // This page is "the other tab": writing here sends a real storage event to the site.
            const choose = (value) => localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, time: Date.now() }));
            const tracked = () => {
                const before = events.length;
                win.madxTrack('probe');
                return events.length > before;
            };
            assert(tracked(), 'tracking is on after consent');

            choose('denied');
            await waitFor(() => !tracked(), 'tracking to stop');

            doc.querySelector('[data-consent-open]').click();
            assert(!doc.querySelector('.consent').hidden, 'the banner is open');
            choose('granted');
            await waitFor(tracked, 'tracking to start again');
            assert(doc.querySelector('.consent').hidden, 'the banner closes: the choice is already made');

            localStorage.removeItem(CONSENT_KEY);
            await waitFor(() => !tracked(), 'tracking to stop when the choice is deleted');
        });
    }, { http: true });

    test('Integration', 'cookie banner: small card in the bottom-right corner, Accept and Decline look the same', async () => {
        await withSite({}, async ({ win, doc }) => {
            const banner = await waitFor(() => doc.querySelector('.consent:not([hidden])'), 'the cookie banner');
            await T.wait(400); // entrance animation
            const box = banner.getBoundingClientRect();
            equal(win.getComputedStyle(banner).position, 'fixed');
            assert(box.left > win.innerWidth / 2, `banner must sit on the right (left edge at ${Math.round(box.left)}px)`);
            assert(win.innerWidth - box.right <= 40 && win.innerHeight - box.bottom <= 40, 'banner must sit in the bottom-right corner');
            assert(box.width <= 360 && box.height <= 260, `banner too big: ${Math.round(box.width)}×${Math.round(box.height)}px`);
            equal(doc.body.firstElementChild, banner, 'banner first in the page for keyboard and screen readers');

            equal(banner.querySelector('a').href, new URL('../privacy.html', location.href).href, 'banner must link the privacy notice');
            const close = banner.querySelector('.consent-close');
            assert(close && close.dataset.choice === 'denied' && close.getAttribute('aria-label'), 'X must exist, be labelled and mean Decline');
            const decline = banner.querySelector('.consent-actions [data-choice="denied"]');
            const accept = banner.querySelector('.consent-actions [data-choice="granted"]');
            const look = (b) => {
                const s = win.getComputedStyle(b);
                return [s.color, s.backgroundColor, s.borderTopColor, s.fontSize, s.fontWeight, Math.round(b.getBoundingClientRect().width)];
            };
            equal(look(decline), look(accept), 'Decline must look exactly like Accept');
        });
    }, { http: true, live: true });

    test('Integration', 'cookie banner: Decline is stored and nothing is tracked', async () => {
        await withSite({}, async ({ doc, events }) => {
            const banner = await waitFor(() => doc.querySelector('.consent:not([hidden])'), 'the cookie banner');
            banner.querySelector('.consent-actions [data-choice="denied"]').click();
            assert(banner.hidden, 'banner should close');
            equal(JSON.parse(localStorage.getItem(CONSENT_KEY)).value, 'denied');
            doc.querySelector('.item .title a').click();
            equal(events.length, 0, 'no events after Decline');
            assert(!doc.querySelector('script[src*="googletagmanager"]'), 'Google Analytics must not load');
            assert(!doc.cookie.includes('_ga'), 'no analytics cookies');
        });
    }, { http: true, live: true });

    test('Integration', 'cookie banner: the X counts as Decline and the banner does not come back', async () => {
        await withSite({}, async ({ frame, doc }) => {
            const banner = await waitFor(() => doc.querySelector('.consent:not([hidden])'), 'the cookie banner');
            banner.querySelector('.consent-close').click();
            assert(banner.hidden, 'X should close the banner');
            equal(JSON.parse(localStorage.getItem(CONSENT_KEY)).value, 'denied');

            const reloaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
            frame.contentWindow.location.reload();
            await reloaded;
            const doc2 = frame.contentDocument;
            await waitFor(() => doc2.querySelector('.item'), 'the reloaded page');
            assert(!doc2.querySelector('.consent:not([hidden])'), 'banner must not reappear after a choice');
        });
    }, { http: true, live: true });

    test('Integration', 'cookie banner: "Cookie settings" reopens it with the current choice, to withdraw consent', async () => {
        await withSite({ consent: 'granted' }, async ({ doc }) => {
            const settings = doc.querySelector('footer [data-consent-open]');
            settings.click();
            const banner = await waitFor(() => doc.querySelector('.consent:not([hidden])'), 'the reopened banner');
            assert(/accepted/.test(banner.querySelector('.consent-status').textContent), 'current choice must be shown');
            equal(doc.activeElement, banner, 'focus moves to the banner');
            banner.querySelector('.consent-actions [data-choice="denied"]').click();
            equal(JSON.parse(localStorage.getItem(CONSENT_KEY)).value, 'denied', 'consent withdrawn');
            equal(doc.activeElement, settings, 'focus returns to Cookie settings');
        });
    }, { http: true, live: true });

    async function withPage(path, fn) {
        const frame = document.createElement('iframe');
        const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
        frame.src = `../${path}`;
        document.getElementById('fixture').append(frame);
        try {
            await loaded;
            const win = frame.contentWindow;
            const doc = frame.contentDocument;
            const text = (selector) => doc.querySelector(`.gallery ${selector}`).textContent;
            await fn({
                win,
                doc,
                links: [...doc.querySelectorAll('main figure a')],
                shown: () => [text('.gallery-title'), text('.gallery-text'), text('.gallery-count')],
                picture: () => doc.querySelector('.gallery-stage img').getAttribute('src'),
                press: (key) => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
            });
        } finally {
            frame.remove();
        }
    }

    test('Integration', 'project pages: the bar stays in view, knows the page and leads back to the project in the list', async () => {
        await withPage('projects/nite/ios.html', async ({ win, doc }) => {
            const bar = doc.querySelector('.bar');
            const root = new URL('../', location.href).href;
            equal(doc.querySelector('.bar-back').href, `${root}index.html#nite`);
            equal(doc.querySelector('.bar-pages [aria-current="page"]').textContent, 'iOS app');
            equal([...doc.querySelectorAll('.pager a')].map((a) => a.href.replace(root, '')), ['projects/nite/android.html', 'projects/nite/backend.html']);
            win.scrollTo(0, doc.documentElement.scrollHeight);
            assert(win.scrollY > 500, 'the page scrolls');
            equal(Math.round(bar.getBoundingClientRect().top), 0, 'the bar is still at the top');
            equal(doc.querySelectorAll('[data-version]').length, 1, 'one footer');
        });
    }, { http: true, live: true });

    test('Integration', 'mascot: it walks in and becomes the logo, without making the page wider', async () => {
        await withPage('projects/chinastic/index.html', async ({ win, doc }) => {
            const mascot = doc.querySelector('[data-dragon]');
            const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (still) equal(mascot.dataset.dragon, '', 'whoever asks for less motion sees the logo, still');
            else assert(mascot.dataset.dragon !== '', 'it moves by itself');

            // The journey again on a copy, with a clock of ours: headless Chrome draws no frames.
            const copy = new DOMParser().parseFromString(await fetchText('projects/chinastic/index.html'), 'text/html').querySelector('[data-dragon]');
            const logo = [...copy.children].map((node) => node.tagName);
            mascot.replaceWith(copy);
            const real = window.requestAnimationFrame;
            let next = null;
            let home = false;
            window.requestAnimationFrame = (callback) => { next = callback; };
            try {
                window.LittleDragon.play(copy, () => { home = true; });
                assert(!copy.querySelector('.mascot-eyes'), 'the logo makes room for the dragon');
                for (let now = 1; next && now < 10000; now += 40) {
                    const step = next;
                    next = null;
                    step(now);
                    assert(doc.documentElement.scrollWidth <= win.innerWidth, `sideways scrolling after ${now} ms`);
                }
            } finally {
                window.requestAnimationFrame = real;
            }
            assert(home, 'the journey ends');
            equal([...copy.children].map((node) => node.tagName), logo, 'the logo is back');
        });
    }, { http: true, live: true });

    test('Integration', 'the cookie banner links the privacy notice from the project folders too', async () => {
        const saved = localStorage.getItem(CONSENT_KEY);
        localStorage.removeItem(CONSENT_KEY);
        try {
            await withPage('projects/nite/index.html', async ({ doc }) => {
                equal(doc.querySelector('.consent a').href, new URL('../privacy.html', location.href).href);
            });
        } finally {
            if (saved !== null) localStorage.setItem(CONSENT_KEY, saved);
        }
    }, { http: true, live: true });

    test('Integration', 'image viewer: opens the clicked picture with its caption, arrows move and wrap around', async () => {
        await withPage('projects/jobgate/students.html', async ({ win, doc, links, shown, picture, press }) => {
            const total = links.length;
            assert(!doc.querySelector('.gallery'), 'nothing is added to the page before the first click');
            links[1].click();
            assert(doc.querySelector('.gallery').open, 'the viewer opens');
            equal(shown(), ['The offer', 'Profile, specialisation and contacts', `2 / ${total}`]);
            equal(picture(), links[1].href);
            assert(!doc.querySelector('.gallery-stage [data-phone]'), 'a picture of the computer has no phone around it');

            press('ArrowLeft');
            equal(shown()[2], `1 / ${total}`);
            press('ArrowLeft');
            equal(shown()[2], `${total} / ${total}`, 'before the first comes the last');
            equal(picture(), links[total - 1].href);
            doc.querySelector('.gallery-next').click();
            equal(shown()[2], `1 / ${total}`, 'after the last comes the first');
            doc.querySelector('.gallery-next').click();
            doc.querySelector('.gallery-next').click();
            equal(shown()[0], 'The PDF');

            // Opened or moved with the keyboard, the browser marks the arrow as focused: no frame around it.
            ['.gallery-prev', '.gallery-next'].forEach((name) => {
                const arrow = doc.querySelector(name);
                arrow.focus({ focusVisible: true });
                assert(arrow.matches(':focus-visible'), `${name} has the keyboard focus`);
                equal(win.getComputedStyle(arrow).outlineStyle, 'none', `${name}: no frame`);
            });
        });
    }, { http: true, live: true });

    test('Integration', 'image viewer: closing goes back to the last picture seen; modified clicks keep the link', async () => {
        await withPage('projects/nite/android.html', async ({ win, doc, links, shown, press }) => {
            links[0].click();
            equal(shown().slice(0, 2), ['Events', 'Tonight’s list, with favourites one tap away']);
            const phone = doc.querySelector('.gallery-stage [data-phone="android"]');
            assert(phone && phone.querySelector('img'), 'the phone of the page is in the viewer too');
            const [frame, stage] = [phone, phone.parentNode].map((node) => node.getBoundingClientRect());
            assert(frame.height > 0 && frame.width <= stage.width + 1 && frame.height <= stage.height + 1, 'the whole phone is in view');
            phone.click();
            assert(doc.querySelector('.gallery').open, 'a click on the phone does not close the viewer');
            press('ArrowRight');
            const viewer = doc.querySelector('.gallery');
            viewer.querySelector('.gallery-close').click();
            assert(!viewer.open, 'the X closes the viewer');
            equal(links.indexOf(doc.activeElement), 1, 'the focus is on the last picture seen');

            press('ArrowRight');
            assert(!viewer.open, 'the arrows do nothing when the viewer is closed');

            links[2].click();
            viewer.querySelector('.gallery-stage').click();
            assert(!viewer.open, 'a click beside the picture closes the viewer');

            win.addEventListener('click', (e) => e.preventDefault()); // keep the link from opening
            links[2].dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
            assert(!viewer.open, 'Cmd + click must not open the viewer');
        });
    }, { http: true, live: true });

    window.addEventListener('load', () => window.T.run());
})();
