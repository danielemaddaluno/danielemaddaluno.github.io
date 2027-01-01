/*
 * Portfolio content. Edit this file to change what the site shows.
 *
 * It is a plain script that sets a global (not a JSON file) so the site also
 * works when opened straight from disk (file://), where fetch() of local
 * files is blocked.
 */
window.PORTFOLIO = {
    // What the bar and the footer of every page say (drawn by layout.js).
    site: {
        version: '2.2.0', // the only place to change for a release
        author: 'Daniele Maddaluno',
        email: 'support@madx.it',
    },

    github: {
        // Every public, non-fork repository of these accounts is listed automatically.
        accounts: ['madxit'],
        // Single repositories from other accounts, as "owner/name". Only these are listed.
        repos: [
            'danielemaddaluno/Android-Update-Checker',
            'danielemaddaluno/school-sistemi3',
            'danielemaddaluno/school-course-machinelearning',
            'danielemaddaluno/chocobuzzi',
            'danielemaddaluno/latex-yml',
            'danielemaddaluno/lancia_y_gear_knob',
        ],
        // How long the GitHub API responses are reused from localStorage.
        // Unauthenticated API calls are limited to 60 per hour per visitor IP;
        // each refresh costs one call per account involved.
        cacheMinutes: 60,
    },

    // What a project is. One filter per type above the list (in this order),
    // and a neutral label on each project. The filter link is #<title in lowercase>.
    types: {
        app: { title: 'Apps', label: 'App', description: 'Desktop and web apps, browser extensions and platforms' },
        tool: { title: 'Tools', label: 'Tool', description: 'Scripts and ready-made environments that automate a job' },
        library: { title: 'Libraries', label: 'Library', description: 'Code to reuse in your own projects' },
        template: { title: 'Templates', label: 'Template', description: 'Starters and examples to build on' },
        course: { title: 'Courses', label: 'Course', description: 'Slides and code from my classes' },
    },
    defaultType: 'app',

    // Where a project belongs: the colored tag on each project.
    // Each id needs a color token --ctx-<id> in style.css.
    contexts: {
        tech: { title: 'Tech', description: 'Software, developer tools and maker projects' },
        education: { title: 'Education', description: 'Built for schools, teachers and students' },
        trading: { title: 'Trading', description: 'Tools and research for the financial markets' },
    },
    defaultContext: 'tech',

    // GitHub topics recognized on repositories: add a topic on GitHub to set a
    // project's type or context without editing this file.
    topics: {
        education: { context: 'education' },
        school: { context: 'education' },
        teaching: { context: 'education' },
        trading: { context: 'trading' },
        finance: { context: 'trading' },
        'algorithmic-trading': { context: 'trading' },
        app: { type: 'app' },
        'chrome-extension': { type: 'app' },
        tool: { type: 'tool' },
        library: { type: 'library' },
        template: { type: 'template' },
        boilerplate: { type: 'template' },
        course: { type: 'course' },
        slides: { type: 'course' },
    },

    // Repositories with this GitHub topic are never shown.
    hideTopic: 'portfolio-hide',

    // Per-repository overrides, keyed by repository name (names must be unique
    // across accounts). Every field is optional:
    //   type, context, title, description (English), tech: [..],
    //   links: [{label, url}] (added after "Source"),
    //   homepage: 'url' to replace the repo's website link, or false to hide it,
    //   featured: true (listed first), hidden: true.
    // These entries are also the fallback list when the GitHub API is unreachable.
    repos: {
        // ---------- Apps ----------
        moka: {
            type: 'app',
            context: 'tech',
            title: 'Moka',
            description: 'Lightweight, portable desktop tool for Windows, macOS and Linux that spins up mock HTTP APIs in seconds: define paths, methods, status codes and JSON responses, then watch requests arrive in real time.',
            tech: ['Kotlin'],
        },
        adbmime: {
            type: 'app',
            context: 'tech',
            title: 'AdbMime',
            description: 'Web console to discover, connect and manage many Android devices over ADB at once: install apps, push full-screen or spoken messages, control the screen remotely, and record and replay command sequences. Ready-to-run builds for Windows, macOS and Linux.',
            tech: ['JavaScript', 'Node.js', 'ADB'],
            links: [{ label: 'Releases', url: 'https://github.com/madxit/adbmime/releases' }],
        },
        argo_didup_booster: {
            type: 'app',
            context: 'education',
            title: 'Argo DidUP Booster',
            description: 'Chrome extension for teachers who use the Argo DidUP electronic register: one-click sign-in with SPID or CIE, sign the current lesson or the whole day, jump to roll call, insert prepared topics and homework, and keep the session alive. Independent, unofficial project.',
            tech: ['JavaScript', 'Chrome extension'],
        },
        edt_to_cdc_gadmin_groups: {
            type: 'app',
            context: 'education',
            title: 'EDT → Google Workspace class councils',
            description: 'Desktop app that keeps the class-council mailing lists of a school in sync with the EDT timetable export, through the Google Workspace Admin SDK and Groups Settings APIs. Idempotent, never deletes groups, ships as native installers for macOS and Windows.',
            tech: ['Kotlin', 'Compose Multiplatform', 'Google Workspace APIs'],
        },

        // ---------- Tools ----------
        whispery: {
            type: 'tool',
            context: 'tech',
            title: 'Whispery',
            description: 'Speech-to-text made easy: transcribe audio and video files with OpenAI Whisper and FFmpeg, from Google Colab or from a Docker container on any operating system.',
            tech: ['Python', 'Whisper', 'Docker'],
            homepage: 'https://hub.docker.com/r/danielemaddaluno/whispery',
            links: [{ label: 'Open in Colab', url: 'https://colab.research.google.com/github/madxit/whispery/blob/main/whispery.ipynb' }],
        },
        'school-wp': {
            type: 'tool',
            context: 'education',
            title: 'School WordPress Playground',
            description: 'Docker setup that spins up many isolated WordPress sites for a class, each with its own database, plus phpMyAdmin and a dashboard showing the status of every instance. Made for teaching web development.',
            tech: ['Python', 'Docker', 'WordPress'],
        },
        chocobuzzi: {
            type: 'tool',
            context: 'education',
            title: 'Chocobuzzi',
            description: 'Scripts that set up a school computer lab in one go: they install the course software on student and teacher PCs with Chocolatey, together with the programs that need their own installers, such as Packet Tracer, VirtualBox, MySQL Workbench and the Veyon classroom manager.',
            tech: ['Batch', 'Chocolatey', 'Windows'],
        },

        lancia_y_gear_knob: {
            type: 'tool',
            context: 'tech',
            title: 'Lancia Y gear knob',
            description: 'Replacement gear knob for a Lancia Y, ready to 3D print. A 3D model of the worn original, made with Hunyuan 3D, is rebuilt by a Python pipeline developed with Claude Code: original shape restored, shaft bore added, a snap-in insert with large gear numbers, and fit and palm-comfort checks for every version.',
            tech: ['Python', 'trimesh', '3D printing'],
            // Points to the latest version folder (output/vNN/): update it when a new version is published.
            links: [{ label: 'STL file', url: 'https://github.com/danielemaddaluno/lancia_y_gear_knob/blob/main/output/v05/knob_and_insert_v05.stl' }],
        },

        // ---------- Libraries ----------
        'Android-Update-Checker': {
            type: 'library',
            context: 'tech',
            title: 'Android Update Checker',
            description: 'Android library that checks in the background whether a newer version of your app has been published on the Google Play Store, by parsing the store page with Jsoup, so you can invite users to update.',
            tech: ['Java', 'Android', 'Jsoup'],
            links: [{ label: 'Maven Central', url: 'https://central.sonatype.com/artifact/com.github.danielemaddaluno.androidupdatechecker/library' }],
        },

        // ---------- Templates ----------
        'latex-yml': {
            type: 'template',
            context: 'tech',
            title: 'LaTeX YML',
            description: 'Template that compiles a LaTeX presentation with GitHub Actions on every push and publishes the PDF as a release, so slides are always one link away.',
            tech: ['LaTeX', 'GitHub Actions'],
            links: [{ label: 'Sample PDF', url: 'https://github.com/danielemaddaluno/latex-yml/releases/latest/download/presentation.pdf' }],
        },
        jeldock: {
            type: 'template',
            context: 'tech',
            title: 'Jeldock',
            description: 'Step-by-step example to run Docker Compose apps on a Jelastic cloud environment, with Let\'s Encrypt SSL certificates on a custom domain and Portainer to manage the containers.',
            tech: ['Docker', 'Jelastic', 'Portainer'],
        },
        pyjel: {
            type: 'template',
            context: 'tech',
            title: 'Pyjel',
            description: 'Starter for a Python web app (WSGI or ASGI, served by Apache) that deploys on Jelastic straight from Git, with a setup script and instructions to run it locally.',
            tech: ['Python', 'ASGI', 'Jelastic'],
        },
        uvicorny: {
            type: 'template',
            context: 'tech',
            title: 'Uvicorny',
            description: 'Minimal Docker Compose base for a Uvicorn (Python ASGI) app, deployable on Jelastic in a few clicks.',
            tech: ['Python', 'Uvicorn', 'Docker'],
        },

        // ---------- Courses ----------
        'school-sistemi3': {
            type: 'course',
            context: 'education',
            title: 'Systems and Networks, 3rd year',
            description: 'Slides and lab material for the third-year Systems and Networks course of an Italian technical high school (in Italian). The slides are written in LaTeX and published automatically as a PDF with every update.',
            tech: ['LaTeX'],
            links: [
                { label: 'Slides (PDF)', url: 'https://github.com/danielemaddaluno/school-sistemi3/releases/latest/download/presentation.pdf' },
                { label: 'Code (ZIP)', url: 'https://github.com/danielemaddaluno/school-sistemi3/releases/latest/download/codes.zip' },
            ],
        },
        'school-course-machinelearning': {
            type: 'course',
            context: 'education',
            title: 'Machine Learning',
            description: 'Slides and R code for an introductory Machine Learning course (in Italian), written in LaTeX and published automatically as a PDF.',
            tech: ['R', 'LaTeX'],
            links: [
                { label: 'Slides (PDF)', url: 'https://github.com/danielemaddaluno/school-course-machinelearning/releases/latest/download/presentation.pdf' },
                { label: 'Code (ZIP)', url: 'https://github.com/danielemaddaluno/school-course-machinelearning/releases/latest/download/codes.zip' },
            ],
        },
    },

    // Work that does not live in a public GitHub repository.
    //   id, type, context, title, description, tech: [..], links: [{label, url}],
    //   page: 'projects/<id>/index.html' (optional): a page of this site that presents the project;
    //   the title and a "Learn more" link open it, before any other link,
    //   pages: [{file, title}]: its subpages in the same folder, in reading order (bar and next page),
    //   sites: [{label, url}] (optional): where it is online, as buttons wherever a page has [data-sites],
    //   note: the note at the end of its pages, wherever a page has [data-note],
    //   date: 'YYYY-MM-DD' (optional), featured: true (optional).
    projects: [
        {
            id: 'jobgate',
            type: 'app',
            context: 'education',
            title: 'JobGate',
            description: 'Job portal of a school: approved companies publish job offers, students see the ones for their specialisation and decide whether to apply. Their data are never passed to companies. Running for two technical schools in Prato, Italy.',
            tech: ['Java', 'Jakarta Faces', 'PrimeFaces'],
            page: 'projects/jobgate/index.html',
            pages: [
                { file: 'access.html', title: 'Access' },
                { file: 'students.html', title: 'Students' },
                { file: 'companies.html', title: 'Companies' },
                { file: 'staff.html', title: 'School staff' },
            ],
            sites: [
                { label: 'ITS Tullio Buzzi', url: 'https://jobgate.tulliobuzzi.edu.it/' },
                { label: 'IIS Paolo Dagomari', url: 'https://jobgatedagomari.it/' },
            ],
            note: 'These screenshots were taken in December 2026 by running the same version of JobGate on a local machine. The school, people, companies, job offers and contacts are invented, and so are the avatars.',
            links: [],
            featured: true,
        },
        {
            id: 'xlearno',
            type: 'app',
            context: 'education',
            title: 'xlearno',
            description: 'The home of a small family of free learning tools: learn x, and choose what x is. An animated page in nine languages that leads to Chinastic and Vocabia.',
            tech: ['JavaScript', 'WebGL', 'nginx'],
            page: 'projects/xlearno/index.html',
            sites: [{ label: 'xlearno.com', url: 'https://xlearno.com/' }],
            note: 'These pictures and videos were made in December 2026 by running xlearno, Vocabia and Chinastic on a local machine. The videos have no sound.',
            links: [],
            date: '2026-12-29',
        },
        {
            id: 'vocabia',
            type: 'app',
            context: 'education',
            title: 'Vocabia',
            description: 'A miniature 3D world for learning the words of a new language: explore 32 places with a little animal, test yourself, then race other players. More than 900 words in nine languages.',
            tech: ['TypeScript', 'Three.js', 'WebSocket'],
            page: 'projects/vocabia/index.html',
            pages: [
                { file: 'play.html', title: 'The three modes' },
                { file: 'places.html', title: 'The places' },
                { file: 'technology.html', title: 'How it is built' },
            ],
            sites: [{ label: 'xlearno.com/vocabia', url: 'https://xlearno.com/vocabia/' }],
            note: 'These pictures and videos were made in December 2026 by running Vocabia on a local machine. The players, their nicknames and their points are invented, and the opponents in the match are bots. The videos have no sound and some are shortened.',
            links: [],
            date: '2026-12-29',
        },
        {
            id: 'chinastic',
            type: 'app',
            context: 'education',
            title: 'Chinastic',
            description: 'A toolbox for studying Chinese: videos with synced subtitles, graded stories, stroke order, radicals, flashcards and a map of the 5000 HSK words.',
            tech: ['TypeScript', 'React', 'MySQL'],
            page: 'projects/chinastic/index.html',
            pages: [
                { file: 'watch-and-read.html', title: 'Videos and stories' },
                { file: 'characters.html', title: 'Characters' },
                { file: 'words.html', title: 'Words' },
            ],
            sites: [{ label: 'chinastic.com', url: 'https://chinastic.com/' }],
            note: 'These pictures and videos were made in December 2026 by running Chinastic on a local machine. The learner, the progress, the videos in the library and their covers are invented; the videos on this page have no sound.',
            links: [],
            date: '2026-12-29',
        },
        {
            id: 'nite',
            type: 'app',
            context: 'tech',
            title: 'Nite',
            description: 'Platform for clubs and event organisers to sell tickets and tables online: Android and iOS apps, a web back office and QR code check-in at the door. Developed from 2017 to 2019.',
            tech: ['Java', 'Swift', 'Kotlin'],
            // Discontinued: there is no live site to link.
            page: 'projects/nite/index.html',
            pages: [
                { file: 'android.html', title: 'Android app' },
                { file: 'ios.html', title: 'iOS app' },
                { file: 'backend.html', title: 'Back end' },
                { file: 'website.html', title: 'Website' },
                { file: 'design.html', title: 'Design' },
            ],
            note: 'These screenshots were taken in 2026 by running the original code on a local machine. Users, venues, events and sales figures are invented, and payments were simulated.',
            links: [],
            date: '2019-11-09',
        },
        {
            id: 'traderbay',
            type: 'app',
            context: 'trading',
            title: 'TraderBay',
            description: 'Back end of a programme that trained and funded futures traders: it collected every trade from the trading platform, measured how it went, and fed the web panel of the trading desk. Developed from 2021 to 2022, then stopped for lack of funding.',
            tech: ['Java', 'WebSocket', 'PrimeFaces'],
            // Discontinued: there is no live site to link.
            page: 'projects/traderbay/index.html',
            pages: [
                { file: 'backend.html', title: 'Back end' },
                { file: 'trading-desk.html', title: 'Trading desk' },
                { file: 'website.html', title: 'Website' },
            ],
            note: 'TraderBay no longer exists: this page describes past work, it does not offer any service and it is not investment advice.',
            links: [],
            date: '2022-01-17',
        },
        {
            id: 'subtitlit',
            type: 'app',
            context: 'tech',
            title: "Subtitl'it",
            description: 'Finds the subtitles of a film or an episode, in the languages you choose, and plays them on your own video before you download them. Online for a few years, it no longer exists.',
            tech: ['JavaScript', 'Node.js'],
            page: 'projects/subtitlit/index.html',
            note: 'These pictures and the video were made in December 2026 by running the website on a local machine. The cartoon, its title and the list of subtitles are invented. The video has no sound and is shortened.',
            links: [],
            date: '2022-10-31',
        },
        {
            id: 'cardreader',
            type: 'app',
            context: 'education',
            title: 'CardReader',
            description: 'Turns an Android phone into a card reader for schools: hold a card near it, and it shows, records and reads aloud whose card it is.',
            tech: ['Android', 'NFC', 'PaperCut'],
            page: 'projects/cardreader/index.html',
            note: 'These pictures and the video were made in December 2026 by running the app on a local machine, never connected to a school. The student, the cards and their numbers are invented, and the scan is simulated. The voice is the one the app uses.',
            links: [],
            date: '2021-12-31',
        },
        {
            id: 'arts',
            type: 'app',
            context: 'tech',
            title: 'Arts',
            description: 'Small animations drawn live in the browser: flowers, dots, squares and cubes, each one following a few simple rules.',
            tech: ['Processing', 'Canvas'],
            page: 'projects/arts/index.html',
            note: 'These animations were written again for the browser in December 2026, following the original ones.',
            links: [],
            date: '2020-05-31',
        },
        {
            id: 'screenlight',
            type: 'app',
            context: 'tech',
            title: 'ScreenLight',
            description: 'Turns the whole screen of an Android phone white, at full brightness: the phone becomes a lamp. No longer available on the store.',
            tech: ['Android'],
            page: 'projects/screenlight/index.html',
            note: 'These pictures were made in December 2026 by running the app of 2014 on a simulated phone. The dark room is drawn.',
            links: [],
            date: '2014-08-31',
        },
        {
            id: 'itnews',
            type: 'app',
            context: 'tech',
            title: 'ITNews',
            description: 'The news of Italian newspapers, national and local, starting from the city where you are. No longer available on the store.',
            tech: ['Android', 'RSS'],
            page: 'projects/itnews/index.html',
            note: 'These pictures were made in December 2026 by running the app on a simulated phone. The newspapers, their logos, the articles and the pictures are invented.',
            links: [],
            date: '2014-06-30',
        },
    ],
};
