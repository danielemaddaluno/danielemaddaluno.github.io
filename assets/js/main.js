/*
 * Renders the project list. Public repositories come live from the GitHub
 * REST API (cached in localStorage) and are merged with assets/js/config.js.
 *
 * [data-projects] receives the list (every project, tagged with its category);
 * [data-filters] receives one filter button per category that has projects.
 * The active filter is mirrored in the URL hash (#education) so it can be linked.
 */
(() => {
    'use strict';

    const P = window.PORTFOLIO;

    const CACHE_KEY = 'madx:repos:v1';
    const ALL = 'all';

    // A small subset of GitHub's linguist colors.
    const LANG_COLORS = {
        C: '#555555',
        'C#': '#178600',
        'C++': '#f34b7d',
        CSS: '#563d7c',
        Dart: '#00B4AB',
        Go: '#00ADD8',
        HTML: '#e34c26',
        Java: '#b07219',
        JavaScript: '#f1e05a',
        'Jupyter Notebook': '#DA5B0B',
        Kotlin: '#A97BFF',
        MQL4: '#62A8D6',
        MQL5: '#4A76B8',
        PHP: '#4F5D95',
        Python: '#3572A5',
        R: '#198CE7',
        Rust: '#dea584',
        Shell: '#89e051',
        Swift: '#F05138',
        TypeScript: '#3178c6',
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

    // ---------- Data ----------

    async function loadRepos() {
        const user = P.github.user;
        const cached = storage.get(CACHE_KEY);
        const usable = cached && cached.user === user && Array.isArray(cached.repos);
        const maxAge = (P.github.cacheMinutes || 60) * 60 * 1000;

        if (usable && Date.now() - cached.time < maxAge) {
            return { repos: cached.repos, source: 'cache', time: cached.time };
        }

        try {
            const url = `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`;
            const res = await fetch(url);
            if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
            const repos = (await res.json()).map((r) => ({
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
            storage.set(CACHE_KEY, { user, time, repos });
            return { repos, source: 'live', time };
        } catch (err) {
            console.warn('[portfolio] GitHub API unavailable:', err.message);
            if (usable) return { repos: cached.repos, source: 'stale', time: cached.time };
            return { repos: null, source: 'offline' };
        }
    }

    // Used when the API is unreachable and nothing is cached.
    function fallbackRepos() {
        return Object.keys(P.repos || {}).map((name) => ({
            name,
            description: null,
            url: `https://github.com/${P.github.user}/${name}`,
            homepage: null,
            language: null,
            stars: 0,
            topics: [],
            pushed: null,
            fork: false,
        }));
    }

    function prettify(name) {
        const words = name.replace(/[-_]+/g, ' ').trim();
        return words.charAt(0).toUpperCase() + words.slice(1);
    }

    function knownCategory(id) {
        return P.categories[id] ? id : P.defaultCategory;
    }

    function categoryFor(repo, override) {
        if (override.category) return knownCategory(override.category);
        const fromTopic = repo.topics.map((t) => P.topics[t]).find(Boolean);
        return knownCategory(fromTopic || P.defaultCategory);
    }

    function fromRepo(repo) {
        const o = (P.repos && P.repos[repo.name]) || {};
        const links = [{ label: 'Source', url: repo.url }];
        if (repo.homepage) links.push({ label: 'Website', url: repo.homepage });
        return {
            id: repo.name,
            title: o.title || prettify(repo.name),
            description: o.description || repo.description || '',
            category: categoryFor(repo, o),
            tech: o.tech || (repo.language ? [repo.language] : []),
            stars: repo.stars || 0,
            date: repo.pushed,
            featured: Boolean(o.featured),
            url: repo.url,
            links: links.concat(o.links || []),
        };
    }

    function fromManual(p) {
        const links = p.links || [];
        return {
            id: p.id,
            title: p.title,
            description: p.description || '',
            category: knownCategory(p.category || P.defaultCategory),
            tech: p.tech || [],
            stars: 0,
            date: p.date || null,
            featured: Boolean(p.featured),
            url: links.length ? links[0].url : null,
            links,
        };
    }

    function isVisible(repo) {
        const o = (P.repos && P.repos[repo.name]) || {};
        return !repo.fork && !o.hidden && !repo.topics.includes(P.hideTopic);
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

    function safeUrl(url) {
        return /^https?:\/\//i.test(url || '') ? url : null;
    }

    function trackData(project, linkType) {
        return { project: project.id, category: project.category, link: linkType };
    }

    function renderTag(categoryId) {
        const cat = P.categories[categoryId];
        return el('span', {
            class: 'tag',
            title: cat.description || null,
            dataset: { category: categoryId },
            text: cat.title,
        });
    }

    function renderProject(project) {
        const titleUrl = safeUrl(project.url);
        const title = el('h3', { class: 'title' }, [
            titleUrl
                ? el('a', {
                    href: titleUrl,
                    target: '_blank',
                    rel: 'noopener',
                    text: project.title,
                    dataset: trackData(project, 'title'),
                })
                : document.createTextNode(project.title),
        ]);

        const head = el('div', { class: 'item-head' }, [
            renderTag(project.category),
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
                href,
                target: '_blank',
                rel: 'noopener',
                text: link.label,
                dataset: trackData(project, link.label.toLowerCase()),
            }));
        });
        if (links.childElementCount) meta.append(links);

        return el('article', { class: 'item', dataset: { category: project.category } }, [
            head,
            title,
            project.description ? el('p', { class: 'desc', text: project.description }) : null,
            meta,
        ]);
    }

    function renderSync(result) {
        const profile = el('a', {
            href: `https://github.com/${P.github.user}`,
            target: '_blank',
            rel: 'noopener',
            text: `github.com/${P.github.user}`,
            dataset: { contact: 'github' },
        });
        const note = el('p', { class: 'sync' });
        if (result.source === 'live' || result.source === 'cache') {
            note.append('Synced automatically from ', profile, '.');
        } else if (result.source === 'stale') {
            note.append(`GitHub is unreachable right now: showing the list saved on ${formatDate(new Date(result.time).toISOString())}. See `, profile, '.');
        } else {
            note.append('GitHub is unreachable right now: showing a saved list. See ', profile, '.');
        }
        return note;
    }

    // ---------- Filtering ----------

    function filterFromHash(counts) {
        const id = decodeURIComponent(location.hash.slice(1));
        return counts[id] ? id : ALL;
    }

    function applyFilter(list, filters, active) {
        list.querySelectorAll('.item').forEach((item) => {
            item.hidden = active !== ALL && item.dataset.category !== active;
        });
        if (filters) {
            filters.querySelectorAll('button[data-filter]').forEach((button) => {
                button.setAttribute('aria-pressed', String(button.dataset.filter === active));
            });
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
        Object.entries(P.categories).forEach(([id, cat]) => {
            if (counts[id]) buttons.push(button(id, cat.title, counts[id], cat.description));
        });
        container.replaceChildren(el('ul', {}, buttons.map((b) => el('li', {}, [b]))));
        container.hidden = false;
    }

    function setup(list, filters, projects, result) {
        const counts = {};
        projects.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });

        list.replaceChildren(
            ...(projects.length
                ? projects.map(renderProject)
                : [el('p', { class: 'empty', text: 'Nothing published yet.' })]),
            renderSync(result),
        );

        if (!filters) return;
        renderFilters(filters, counts, projects.length);
        applyFilter(list, filters, filterFromHash(counts));

        filters.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-filter]');
            if (!button) return;
            const active = button.dataset.filter;
            const url = active === ALL ? location.pathname + location.search : `#${active}`;
            try {
                history.replaceState(null, '', url);
            } catch {
                // Some file:// contexts refuse history updates; filtering still works.
            }
            applyFilter(list, filters, active);
            if (typeof window.madxTrack === 'function') {
                window.madxTrack('project_filter', { category: active });
            }
        });

        window.addEventListener('hashchange', () => applyFilter(list, filters, filterFromHash(counts)));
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

    document.querySelectorAll('[data-year]').forEach((node) => {
        node.textContent = String(new Date().getFullYear());
    });

    const list = document.querySelector('[data-projects]');
    if (P && list) {
        loadRepos().then((result) => {
            setup(list, document.querySelector('[data-filters]'), buildProjects(result.repos), result);
        });
    }
})();
