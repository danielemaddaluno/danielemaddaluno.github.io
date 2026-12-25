/*
 * The parts every page has in common, written once: bar at the top, links to the previous and
 * next page, footer. Nothing to run after a change: the browser puts them in place.
 *
 * What they say comes from config.js: `site` (version, contact) and, for each project, `pages`
 * (its subpages, in order), `sites` (addresses where it is online) and `note`.
 *
 * A page only holds the empty places, each with a plain link that works without JavaScript:
 *
 *   <header class="bar" data-bar><a class="bar-back" href="../../index.html">Projects</a></header>
 *   <ul class="portals" data-sites></ul>                      optional: buttons to the live sites
 *   <p class="nite-note"><span data-note></span> ...</p>      optional: the note of the project
 *   <footer class="footer" data-footer><p><a href="../../privacy.html">Privacy</a></p></footer>
 */
(() => {
    'use strict';

    const P = window.PORTFOLIO;

    // Pages live at different depths: every address starts from this file, not from the page.
    const ROOT = new URL('../../', document.currentScript.src).href;
    const urlOf = (path) => new URL(path, ROOT).href;

    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([key, value]) => {
            if (value !== null && value !== undefined) node.setAttribute(key, value);
        });
        node.append(...(children || []));
        return node;
    }

    // ---------- Where we are ----------

    // "projects/nite/ios.html" for every address of that page: GitHub Pages also answers without
    // "index.html" and without ".html".
    function pathOf(address) {
        const url = address.replace(/[?#].*$/, '');
        if (!url.startsWith(ROOT)) return null;
        const path = url.slice(ROOT.length);
        if (path === '' || path.endsWith('/')) return `${path}index.html`;
        return path.endsWith('.html') ? path : `${path}.html`;
    }

    const projects = () => P.projects.filter((project) => project.page);

    // The pages of a project, overview first: it goes by the name of the project.
    function pagesOf(project) {
        const folder = project.page.replace(/index\.html$/, '');
        return [
            { path: project.page, title: project.title },
            ...(project.pages || []).map(({ file, title }) => ({ path: folder + file, title })),
        ];
    }

    const projectOf = (path) => projects().find((project) => pagesOf(project).some((page) => page.path === path)) || null;

    // The list of projects, opened at this one (see "reveal" in main.js).
    const listPath = (project) => `index.html${project ? `#${project.id}` : ''}`;

    // What comes before and after a page: reading on leads through the whole project, then to the next one.
    function neighbours(path) {
        const project = projectOf(path);
        const pages = pagesOf(project);
        const at = pages.findIndex((page) => page.path === path);
        const following = projects()[projects().indexOf(project) + 1];
        const list = (label) => ({ label, title: 'All projects', path: listPath(project) });
        return {
            previous: at > 0 ? { label: 'Previous', ...pages[at - 1] } : list('Back to'),
            next: pages[at + 1] ? { label: 'Next', ...pages[at + 1] }
                : following ? { label: 'Next project', title: following.title, path: following.page }
                    : list('Go to'),
        };
    }

    // ---------- Parts ----------

    function fillBar(bar, path) {
        const project = projectOf(path);
        bar.querySelector('.bar-back').href = urlOf(listPath(project));
        if (project) {
            bar.append(el('nav', { class: 'bar-pages', 'aria-label': `${project.title} pages` }, [
                el('ul', {}, pagesOf(project).map((page) => el('li', {}, [
                    el('a', { href: urlOf(page.path), 'aria-current': page.path === path ? 'page' : null }, [page.title]),
                ]))),
            ]));
        }
        bar.append(el('a', { class: 'bar-home', href: urlOf('index.html') }, [
            el('img', { src: urlOf('assets/images/avatar.jpg'), alt: '', width: 28, height: 28 }),
            P.site.author,
        ]));
    }

    function pager(path) {
        const link = (name, { label, title, path: to }) => el('a', { class: `pager-${name}`, href: urlOf(to) }, [
            el('span', {}, [label]), ' ', title,
        ]);
        const { previous, next } = neighbours(path);
        return el('nav', { class: 'pager', 'aria-label': 'Previous and next page' }, [link('previous', previous), link('next', next)]);
    }

    function fillFooter(footer) {
        footer.replaceChildren(
            el('p', {}, [
                el('a', { href: urlOf('index.html') }, [P.site.author]),
                ` © ${new Date().getFullYear()} · `,
                el('span', { 'data-version': '' }, [`v${P.site.version}`]),
            ]),
            el('p', {}, [
                el('a', { href: `mailto:${P.site.email}` }, [P.site.email]), ' · ',
                el('a', { href: urlOf('privacy.html') }, ['Privacy']), ' · ',
                el('button', { type: 'button', class: 'linklike', 'data-consent-open': '' }, ['Cookie settings']),
            ]),
        );
    }

    function fillSites(list, project) {
        list.setAttribute('aria-label', `${project.title} online`);
        list.replaceChildren(...project.sites.map(({ label, url }) => el('li', {}, [
            el('a', {
                href: url, target: '_blank', rel: 'noopener',
                'data-project': project.id, 'data-category': project.type, 'data-link': label.toLowerCase(),
            }, [`Open ${label}`]),
        ])));
    }

    function fill(doc, path) {
        const project = projectOf(path);
        const bar = doc.querySelector('[data-bar]');
        const main = doc.querySelector('main');
        if (bar) {
            fillBar(bar, path);
            main.id = main.id || 'main';
            bar.before(el('a', { class: 'skip', href: `#${main.id}` }, ['Skip to content']));
        }
        if (project) {
            doc.querySelectorAll('[data-sites]').forEach((list) => fillSites(list, project));
            doc.querySelectorAll('[data-note]').forEach((note) => { note.textContent = project.note; });
            main.append(pager(path));
        }
        doc.querySelectorAll('[data-footer]').forEach(fillFooter);
    }

    fill(document, pathOf(location.href));

    // On a phone the pages of a project do not all fit in the bar: scroll just enough to show the
    // one being read, so the name of the project stays in view if it can.
    const current = document.querySelector('.bar-pages [aria-current="page"]');
    if (current) {
        const pages = current.closest('.bar-pages');
        const fade = 28; // where the bar fades out, see .bar-pages in style.css
        pages.scrollLeft = Math.min(current.offsetLeft, current.offsetLeft + current.offsetWidth + fade - pages.clientWidth);
    }

    // Internals exposed for the browser tests in tests/ (the pages do not use this).
    window.PortfolioLayout = Object.freeze({ pathOf, pagesOf, projectOf, neighbours, fill, urlOf });
})();
