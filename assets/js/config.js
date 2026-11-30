/*
 * Portfolio content. Edit this file to change what the site shows.
 *
 * It is a plain script that sets a global (not a JSON file) so the site also
 * works when opened straight from disk (file://), where fetch() of local
 * files is blocked.
 */
window.PORTFOLIO = {
    github: {
        // Public repositories of this user/organization are listed automatically.
        user: 'madxit',
        // How long the GitHub API response is reused from localStorage.
        // Unauthenticated API calls are limited to 60 per hour per visitor IP.
        cacheMinutes: 60,
    },

    // The context a project belongs to: shown as a tag above each project and
    // as a filter above the list. Order here is the order of the filters.
    // The key is the category id; its color lives in style.css (--cat-<id>).
    categories: {
        software: { title: 'Software', description: 'Developer tools, apps and platforms' },
        education: { title: 'Education', description: 'Built for schools, teachers and students' },
        trading: { title: 'Trading', description: 'Tools and research for the financial markets' },
    },

    // Category for repositories that have no override and no matching topic.
    defaultCategory: 'software',

    // GitHub topic -> category. Add a topic to a repo on GitHub to tag it
    // without touching this site.
    topics: {
        education: 'education',
        school: 'education',
        teaching: 'education',
        trading: 'trading',
        finance: 'trading',
        'algorithmic-trading': 'trading',
        software: 'software',
        developer: 'software',
    },

    // Repositories with this GitHub topic are never shown.
    hideTopic: 'portfolio-hide',

    // Per-repository overrides, keyed by repository name. Every field is optional:
    //   category, title, description (English), tech: [..], links: [{label, url}],
    //   featured: true (listed first), hidden: true.
    // These entries are also the fallback list when the GitHub API is unreachable.
    repos: {
        moka: {
            category: 'software',
            title: 'Moka',
            description: 'Lightweight, portable desktop tool for Windows, macOS and Linux that spins up mock HTTP APIs in seconds: define paths, methods, status codes and JSON responses, then watch requests arrive in real time.',
            tech: ['Kotlin'],
        },
        adbmime: {
            category: 'software',
            title: 'AdbMime',
            description: 'Web console to discover, connect and manage many Android devices over ADB at once: install apps, push full-screen or spoken messages, control the screen remotely, and record and replay command sequences. Ready-to-run builds for Windows, macOS and Linux.',
            tech: ['JavaScript', 'Node.js', 'ADB'],
            links: [{ label: 'Releases', url: 'https://github.com/madxit/adbmime/releases' }],
        },
        argo_didup_booster: {
            category: 'education',
            title: 'Argo DidUP Booster',
            description: 'Chrome extension for teachers who use the Argo DidUP electronic register: one-click sign-in with SPID or CIE, sign the current lesson or the whole day, jump to roll call, insert prepared topics and homework, and keep the session alive. Independent, unofficial project.',
            tech: ['JavaScript', 'Chrome extension'],
        },
        edt_to_cdc_gadmin_groups: {
            category: 'education',
            title: 'EDT → Google Workspace class councils',
            description: 'Desktop app that keeps the class-council mailing lists of a school in sync with the EDT timetable export, through the Google Workspace Admin SDK and Groups Settings APIs. Idempotent, never deletes groups, ships as native installers for macOS and Windows.',
            tech: ['Kotlin', 'Compose Multiplatform', 'Google Workspace APIs'],
        },
    },

    // Work that does not live in a public GitHub repository.
    //   id, category, title, description, tech: [..], links: [{label, url}],
    //   date: 'YYYY-MM-DD' (optional), featured: true (optional).
    projects: [
        {
            id: 'jobgate',
            category: 'education',
            title: 'JobGate',
            description: 'Placement portal where a school\'s graduates and companies meet: graduate and company profiles, job opportunities and a staff area with Google sign-in, in five languages. Running for two Italian technical schools.',
            tech: ['Java', 'Jakarta Faces', 'PrimeFaces'],
            links: [
                { label: 'ITS Tullio Buzzi', url: 'https://jobgate.tulliobuzzi.edu.it/' },
                { label: 'IIS Paolo Dagomari', url: 'https://jobgatedagomari.it/' },
            ],
            featured: true,
        },
    ],
};
