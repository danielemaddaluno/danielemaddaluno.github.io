/*
 * Renders the project list. Public repositories come live from the GitHub
 * REST API (cached in localStorage) and are merged with assets/js/config.js.
 *
 * [data-projects] receives the list. Each project shows a colored context tag
 * (Tech, Education, Trading) and a type label (App, Tool, Library, ...).
 * [data-filters] receives one filter button per type that has projects.
 * The active filter is mirrored in the URL hash (#courses) so it can be linked; #<project id>
 * opens the list at that project, which is where the project pages lead back to.
 */
(() => {
    'use strict';

    const P = window.PORTFOLIO;

    const CACHE_KEY = 'madx:repos:v2';
    const ALL = 'all';
    const MAX_PAGES = 3; // 100 repositories per page

    // A small subset of GitHub's linguist colors.
    const LANG_COLORS = {
        C: '#555555',
        'C#': '#178600',
        'C++': '#f34b7d',
        CSS: '#563d7c',
        Dart: '#00B4AB',
        Docker: '#384d54',
        Go: '#00ADD8',
        HTML: '#e34c26',
        Java: '#b07219',
        JavaScript: '#f1e05a',
        'Jupyter Notebook': '#DA5B0B',
        Kotlin: '#A97BFF',
        LaTeX: '#3D6117',
        MQL4: '#62A8D6',
        MQL5: '#4A76B8',
        PHP: '#4F5D95',
        Python: '#3572A5',
        R: '#198CE7',
        Rust: '#dea584',
        Shell: '#89e051',
        Swift: '#F05138',
        TypeScript: '#3178c6',
        Batch: '#C1F12E',
    };

    // Friendlier labels for well-known "website" links set on GitHub repositories.
    const HOMEPAGE_LABELS = {
        'hub.docker.com': 'Docker Hub',
        'play.google.com': 'Google Play',
        'chromewebstore.google.com': 'Chrome Web Store',
        'pypi.org': 'PyPI',
        'www.npmjs.com': 'npm',
    };

    const storage = {
        get(key) {
            try {
                return JSON.parse(localStorage.getItem(key));
            } catch {
                return null;
            }
        },
        set(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch {
                // Storage can be unavailable (private mode, file://, quota): just skip caching.
            }
        },
    };

    // ---------- Sources ----------

    const accounts = () => P.github.accounts || [];
    const extraRepos = () => (P.github.repos || []).map((full) => {
        const [owner, name] = full.split('/');
        return { owner, name };
    });

    // Owners to fetch, each with the repositories to keep (null = all of them).
    function sources() {
        const map = new Map();
        accounts().forEach((owner) => map.set(owner.toLowerCase(), { owner, names: null }));
        extraRepos().forEach(({ owner, name }) => {
            const key = owner.toLowerCase();
            if (!map.has(key)) map.set(key, { owner, names: new Set() });
            const source = map.get(key);
            if (source.names) source.names.add(name.toLowerCase());
        });
        return [...map.values()];
    }

    function sourceSignature() {
        return JSON.stringify([accounts(), P.github.repos || []]);
    }

    async function fetchOwner(owner) {
        const repos = [];
        for (let page = 1; page <= MAX_PAGES; page++) {
            const url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?per_page=100&sort=pushed&page=${page}`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`GitHub API responded ${res.status} for ${owner}`);
            const batch = await res.json();
            repos.push(...batch);
            if (batch.length < 100) break;
        }
        return repos;
    }

    async function loadRepos() {
        const signature = sourceSignature();
        const cached = storage.get(CACHE_KEY);
        const usable = cached && cached.signature === signature && Array.isArray(cached.repos);
        const maxAge = (P.github.cacheMinutes || 60) * 60 * 1000;

        if (usable && Date.now() - cached.time < maxAge) {
            return { repos: cached.repos, source: 'cache', time: cached.time };
        }

        try {
            const lists = await Promise.all(sources().map(async ({ owner, names }) => {
                const all = await fetchOwner(owner);
                return names ? all.filter((r) => names.has(r.name.toLowerCase())) : all;
            }));
            const seen = new Set();
            const repos = lists.flat()
                .filter((r) => !seen.has(r.name.toLowerCase()) && seen.add(r.name.toLowerCase()))
                .map((r) => ({
                    name: r.name,
                    description: r.description,
                    url: r.html_url,
                    homepage: r.homepage,
                    language: r.language,
                    stars: r.stargazers_count,
                    topics: r.topics || [],
                    pushed: r.pushed_at,
                    fork: r.fork,
                }));
            const time = Date.now();
            storage.set(CACHE_KEY, { signature, time, repos });
            return { repos, source: 'live', time };
        } catch (err) {
            console.warn('[portfolio] GitHub API unavailable:', err.message);
            if (usable) return { repos: cached.repos, source: 'stale', time: cached.time };
            return { repos: null, source: 'offline' };
        }
    }

    // Used when the API is unreachable and nothing is cached.
    function fallbackRepos() {
        const owners = new Map(extraRepos().map(({ owner, name }) => [name.toLowerCase(), owner]));
        return Object.keys(P.repos || {}).map((name) => ({
            name,
            description: null,
            url: `https://github.com/${owners.get(name.toLowerCase()) || accounts()[0]}/${name}`,
            homepage: null,
            language: null,
            stars: 0,
            topics: [],
            pushed: null,
            fork: false,
        }));
    }

    // ---------- Model ----------

    function prettify(name) {
        const words = name.replace(/[-_]+/g, ' ').trim();
        return words.charAt(0).toUpperCase() + words.slice(1);
    }

    const validType = (id) => (P.types[id] ? id : P.defaultType);
    const validContext = (id) => (P.contexts[id] ? id : P.defaultContext);

    function fromTopics(topics, key) {
        const hit = topics.map((t) => P.topics[t]).find((rule) => rule && rule[key]);
        return hit ? hit[key] : null;
    }

    function homepageLink(repo, override) {
        if (override.homepage === false) return null;
        const url = override.homepage || repo.homepage;
        if (!url) return null;
        let label = 'Website';
        try {
            label = HOMEPAGE_LABELS[new URL(url).hostname] || label;
        } catch {
            return null;
        }
        return { label, url };
    }

    function override(name) {
        return (P.repos && P.repos[name]) || {};
    }

    function fromRepo(repo) {
        const o = override(repo.name);
        const links = [{ label: 'Source', url: repo.url }];
        const home = homepageLink(repo, o);
        if (home) links.push(home);
        return {
            id: repo.name,
            title: o.title || prettify(repo.name),
            description: o.description || repo.description || '',
            type: validType(o.type || fromTopics(repo.topics, 'type')),
            context: validContext(o.context || fromTopics(repo.topics, 'context')),
            tech: o.tech || (repo.language ? [repo.language] : []),
            stars: repo.stars || 0,
            date: repo.pushed,
            featured: Boolean(o.featured),
            url: repo.url,
            links: links.concat(o.links || []),
        };
    }

    function fromManual(p) {
        const links = (p.page ? [{ label: 'Learn more', url: p.page }] : []).concat(p.links || []);
        return {
            id: p.id,
            title: p.title,
            description: p.description || '',
            type: validType(p.type),
            context: validContext(p.context),
            tech: p.tech || [],
            stars: 0,
            date: p.date || null,
            featured: Boolean(p.featured),
            url: links.length ? links[0].url : null,
            links,
        };
    }

    function isVisible(repo) {
        return !repo.fork && !override(repo.name).hidden && !repo.topics.includes(P.hideTopic);
    }

    function byRelevance(a, b) {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (a.date !== b.date) {
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date < b.date ? 1 : -1;
        }
        return a.title.localeCompare(b.title);
    }

    function buildProjects(repos) {
        const list = (repos || fallbackRepos()).filter(isVisible).map(fromRepo);
        return list.concat((P.projects || []).map(fromManual)).sort(byRelevance);
    }

    // ---------- Rendering ----------

    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([key, value]) => {
            if (value === null || value === undefined || value === false) return;
            if (key === 'text') node.textContent = value;
            else if (key === 'dataset') Object.assign(node.dataset, value);
            else node.setAttribute(key, value);
        });
        (children || []).forEach((child) => child && node.append(child));
        return node;
    }

    function formatDate(iso) {
        return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    // A page of this site, e.g. "projects/nite/index.html" (relative, so it also works on file://).
    const isLocalPage = (url) => /^(?:[\w-]+\/)*[\w-]+\.html$/.test(url || '');

    function safeUrl(url) {
        return /^https?:\/\//i.test(url || '') || isLocalPage(url) ? url : null;
    }

    // Other sites open in a new tab, pages of this site in the same one.
    function linkAttrs(href) {
        return isLocalPage(href) ? { href } : { href, target: '_blank', rel: 'noopener' };
    }

    function trackData(project, linkType) {
        return { project: project.id, category: project.type, link: linkType };
    }

    function renderLabels(project) {
        const context = P.contexts[project.context];
        const type = P.types[project.type];
        return el('span', { class: 'labels' }, [
            el('span', {
                class: 'tag',
                title: context.description || null,
                dataset: { context: project.context },
                text: context.title,
            }),
            el('span', { class: 'kind', title: type.description || null, text: type.label }),
        ]);
    }

    function renderProject(project) {
        const titleUrl = safeUrl(project.url);
        const title = el('h3', { class: 'title' }, [
            titleUrl
                ? el('a', {
                    ...linkAttrs(titleUrl),
                    text: project.title,
                    dataset: trackData(project, 'title'),
                })
                : document.createTextNode(project.title),
        ]);

        const head = el('div', { class: 'item-head' }, [
            renderLabels(project),
            project.date ? el('time', { class: 'date', datetime: project.date, title: 'Last update', text: formatDate(project.date) }) : null,
        ]);

        const meta = el('div', { class: 'meta' });

        if (project.tech.length) {
            const tech = el('span', { class: 'tech' });
            const color = LANG_COLORS[project.tech[0]];
            const dot = el('span', { class: 'dot', 'aria-hidden': 'true' });
            if (color) dot.style.setProperty('--dot', color);
            tech.append(dot, project.tech.join(' · '));
            meta.append(tech);
        }

        if (project.stars > 0) {
            meta.append(el('span', { class: 'stars', title: 'GitHub stars', text: `★ ${project.stars}` }));
        }

        const links = el('span', { class: 'links' });
        project.links.forEach((link) => {
            const href = safeUrl(link.url);
            if (!href) return;
            links.append(el('a', {
                ...linkAttrs(href),
                text: link.label,
                dataset: trackData(project, link.label.toLowerCase()),
            }));
        });
        if (links.childElementCount) meta.append(links);

        return el('article', { class: 'item', id: project.id, dataset: { type: project.type } }, [
            head,
            title,
            project.description ? el('p', { class: 'desc', text: project.description }) : null,
            meta,
        ]);
    }

    function renderSync(result) {
        const owners = [...new Set(sources().map((s) => s.owner))];
        const profiles = owners.map((owner) => el('a', {
            href: `https://github.com/${owner}`,
            target: '_blank',
            rel: 'noopener',
            text: `github.com/${owner}`,
            dataset: { contact: 'github' },
        }));
        const joined = [];
        profiles.forEach((link, i) => {
            if (i > 0) joined.push(i === profiles.length - 1 ? ' and ' : ', ');
            joined.push(link);
        });

        const note = el('p', { class: 'sync' });
        if (result.source === 'live' || result.source === 'cache') {
            note.append('Synced automatically from ', ...joined, '.');
        } else if (result.source === 'stale') {
            note.append(`GitHub is unreachable right now: showing the list saved on ${formatDate(new Date(result.time).toISOString())}. See `, ...joined, '.');
        } else {
            note.append('GitHub is unreachable right now: showing a saved list. See ', ...joined, '.');
        }
        return note;
    }

    // ---------- Filtering ----------

    const slugOf = (typeId) => P.types[typeId].title.toLowerCase().replace(/\s+/g, '-');

    function filterFromHash(counts, hash = location.hash) {
        let slug = hash.replace(/^#/, '');
        try {
            slug = decodeURIComponent(slug);
        } catch {
            // Malformed address such as "#%": no filter has that name, so everything is shown.
        }
        slug = slug.toLowerCase();
        const id = Object.keys(P.types).find((t) => slugOf(t) === slug);
        return id && counts[id] ? id : ALL;
    }

    function applyFilter(list, filters, active) {
        list.querySelectorAll('.item').forEach((item) => {
            item.hidden = active !== ALL && item.dataset.type !== active;
        });
        filters.querySelectorAll('button[data-filter]').forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === active));
        });
    }

    // Coming back from a project: show it in the list, instead of starting again from the top.
    function reveal(list, hash = location.hash) {
        const item = [...list.querySelectorAll('.item')].find((node) => `#${node.id}` === hash);
        if (!item) return;
        item.scrollIntoView({ block: 'center', behavior: 'instant' });
        item.classList.add('found');
        try {
            // From here on the browser remembers the position by itself, also after a reload.
            history.replaceState(null, '', location.pathname + location.search);
        } catch {
            // Some file:// contexts refuse history updates: the address keeps the name of the project.
        }
    }

    function renderFilters(container, counts, total) {
        const button = (id, label, count, description) => el('button', {
            type: 'button',
            title: description || null,
            'aria-label': `${label}: ${count} ${count === 1 ? 'project' : 'projects'}`,
            'aria-pressed': 'false',
            dataset: { filter: id },
        }, [
            document.createTextNode(label),
            el('span', { class: 'count', 'aria-hidden': 'true', text: String(count) }),
        ]);

        const buttons = [button(ALL, 'All', total, 'Every project')];
        Object.entries(P.types).forEach(([id, type]) => {
            if (counts[id]) buttons.push(button(id, type.title, counts[id], type.description));
        });
        container.replaceChildren(el('ul', {}, buttons.map((b) => el('li', {}, [b]))));
    }

    function setup(list, filters, projects, result) {
        const counts = {};
        projects.forEach((p) => { counts[p.type] = (counts[p.type] || 0) + 1; });

        list.replaceChildren(
            ...(projects.length
                ? projects.map(renderProject)
                : [el('p', { class: 'empty', text: 'Nothing published yet.' })]),
            renderSync(result),
        );

        if (!filters) return;
        renderFilters(filters, counts, projects.length);
        applyFilter(list, filters, filterFromHash(counts));
        reveal(list);

        filters.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-filter]');
            if (!button) return;
            const active = button.dataset.filter;
            const url = active === ALL ? location.pathname + location.search : `#${slugOf(active)}`;
            try {
                history.replaceState(null, '', url);
            } catch {
                // Some file:// contexts refuse history updates; filtering still works.
            }
            applyFilter(list, filters, active);
            // The filters stay in view while the list scrolls: a new choice starts from its first project.
            if (list.getBoundingClientRect().top < filters.offsetHeight) list.scrollIntoView({ behavior: 'instant' });
            if (typeof window.madxTrack === 'function') {
                window.madxTrack('project_filter', { category: active });
            }
        });

        window.addEventListener('hashchange', () => {
            applyFilter(list, filters, filterFromHash(counts));
            reveal(list);
        });
    }

    // ---------- Wiring ----------

    // Analytics events (no-ops until the visitor accepts cookies, see analytics.js).
    document.addEventListener('click', (event) => {
        if (typeof window.madxTrack !== 'function') return;

        const project = event.target.closest('a[data-project]');
        if (project) {
            window.madxTrack('project_click', {
                project: project.dataset.project,
                category: project.dataset.category,
                link_type: project.dataset.link,
            });
            return;
        }

        // Every mailto: link counts as an email contact; other contact links carry data-contact.
        const contact = event.target.closest('a[href^="mailto:"], a[data-contact]');
        if (contact) {
            window.madxTrack('contact_click', { method: contact.dataset.contact || 'email' });
        }
    });

    const list = document.querySelector('[data-projects]');
    if (P && list) {
        loadRepos().then((result) => {
            setup(list, document.querySelector('[data-filters]'), buildProjects(result.repos), result);
        });
    }

    // Internals exposed for the browser tests in tests/ (the page itself does not use this).
    window.PortfolioCore = Object.freeze({
        CACHE_KEY,
        sources,
        sourceSignature,
        fallbackRepos,
        fromRepo,
        fromManual,
        isVisible,
        byRelevance,
        buildProjects,
        homepageLink,
        slugOf,
        filterFromHash,
        renderProject,
        renderFilters,
        applyFilter,
    });
})();
