/*
 * Cookie consent and Google Analytics 4, following the GDPR and the Italian Garante's
 * cookie guidelines (10 June 2021):
 *
 * - Nothing non-essential runs before consent: gtag.js is not even downloaded until the
 *   visitor clicks Accept ("basic" consent mode). Scrolling or browsing is never consent.
 * - The banner is a small card in the bottom-right corner: no overlay, no cookie wall,
 *   the page stays fully usable. Accept and Decline look the same; the X equals Decline.
 * - Every choice, X included, is remembered for about six months and then asked again.
 *   Bump the version in CONSENT_KEY to ask everyone again (e.g. when tracking changes).
 * - Any [data-consent-open] element (footer "Cookie settings") reopens the banner, showing
 *   the current choice, so consent can be withdrawn as easily as it was given.
 * - A choice made in one tab applies at once to the other open tabs of the site.
 * - GA loads only on the production hosts; elsewhere events are logged to the console.
 *
 * Exposes window.madxTrack(eventName, params) and window.madxConsent (used by the tests).
 */
(() => {
    'use strict';

    const GA_ID = 'G-R543R4KZJH';
    const PRODUCTION_HOSTS = ['madx.it', 'www.madx.it'];
    const CONSENT_KEY = 'madx:consent:v1';
    const CONSENT_MAX_AGE = 180 * 24 * 60 * 60 * 1000; // ask again after ~6 months
    const COOKIE_MAX_AGE = 395 * 24 * 60 * 60; // ~13 months, in seconds

    // Pages live at different depths (index.html, projects/<name>/...): start from this file, not from the page.
    const PRIVACY_URL = new URL('../../privacy.html', document.currentScript.src).href;

    const isProduction = PRODUCTION_HOSTS.includes(location.hostname);

    window.dataLayer = window.dataLayer || [];
    function gtag() {
        window.dataLayer.push(arguments);
    }

    gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
    });

    let active = false;

    function start() {
        if (active) return;
        active = true;
        if (!isProduction) {
            console.info(`[analytics] consent granted, but Google Analytics is disabled on "${location.hostname || 'file://'}".`);
            return;
        }
        window[`ga-disable-${GA_ID}`] = false;
        gtag('consent', 'update', { analytics_storage: 'granted' });
        if (!window.gtag) {
            window.gtag = gtag;
            gtag('js', new Date());
            gtag('config', GA_ID, {
                allow_google_signals: false,
                allow_ad_personalization_signals: false,
                cookie_expires: COOKIE_MAX_AGE,
            });
            const script = document.createElement('script');
            script.async = true;
            script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
            document.head.append(script);
        }
    }

    function stop() {
        active = false;
        window[`ga-disable-${GA_ID}`] = true;
        gtag('consent', 'update', { analytics_storage: 'denied' });
        // Remove cookies GA may have set (_ga, _ga_<ID>) on this host and its parent domain.
        const parts = location.hostname.split('.');
        const domains = ['', location.hostname, `.${parts.slice(-2).join('.')}`];
        document.cookie.split(';').map((c) => c.split('=')[0].trim())
            .filter((name) => name.startsWith('_ga'))
            .forEach((name) => domains.forEach((domain) => {
                document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
            }));
    }

    window.madxTrack = (name, params) => {
        if (!active) return;
        if (isProduction) gtag('event', name, params || {});
        else console.info(`[analytics] ${name} (not sent outside madx.it)`, params || {});
    };

    // ---------- Stored choice ----------

    function readChoice() {
        try {
            const saved = JSON.parse(localStorage.getItem(CONSENT_KEY));
            if (saved && (saved.value === 'granted' || saved.value === 'denied')
                && Date.now() - saved.time < CONSENT_MAX_AGE) {
                return saved;
            }
        } catch {
            // Unreadable storage: treat as "not asked yet".
        }
        return null;
    }

    function saveChoice(value) {
        try {
            localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, time: Date.now() }));
        } catch {
            // Without storage the banner simply shows again on the next page.
        }
    }

    // ---------- Banner ----------

    let banner = null;
    let opener = null;

    function buildBanner() {
        const root = document.createElement('div');
        root.className = 'consent';
        root.setAttribute('role', 'region');
        root.setAttribute('aria-label', 'Cookie preferences');
        root.tabIndex = -1;
        root.hidden = true;
        root.innerHTML = `
            <button type="button" class="consent-close" data-choice="denied"
                aria-label="Close and decline analytics cookies" title="Close (same as Decline)">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>
            </button>
            <p><strong>Cookies.</strong> This site only uses the technical storage it needs to work.
                With your consent it also uses Google Analytics cookies to count visits and clicks.
                <a data-privacy>Privacy and cookies</a></p>
            <p class="consent-status" hidden></p>
            <div class="consent-actions">
                <button type="button" data-choice="denied">Decline</button>
                <button type="button" data-choice="granted">Accept</button>
            </div>`;
        root.querySelector('[data-privacy]').href = PRIVACY_URL;
        root.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-choice]');
            if (!button) return;
            const value = button.dataset.choice;
            saveChoice(value);
            root.hidden = true;
            if (value === 'granted') start();
            else stop();
            if (opener && document.contains(opener)) opener.focus();
            opener = null;
        });
        // First in the page, so keyboard and screen reader users meet it first.
        document.body.prepend(root);
        return root;
    }

    function showBanner(fromButton) {
        banner = banner || buildBanner();
        const status = banner.querySelector('.consent-status');
        const choice = readChoice();
        status.hidden = !choice;
        if (choice) {
            const date = new Date(choice.time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            status.textContent = `Your current choice: ${choice.value === 'granted' ? 'accepted' : 'declined'} on ${date}.`;
        }
        banner.hidden = false;
        if (fromButton) {
            opener = fromButton;
            banner.focus();
        }
    }

    window.madxConsent = Object.freeze({ key: CONSENT_KEY, maxAgeDays: 180, open: () => showBanner(null) });

    const choice = readChoice();
    if (choice && choice.value === 'granted') start();

    // ---------- Other open tabs ----------

    // Follow the stored choice: withdrawing consent in one tab must stop the tracking in all of them.
    function followStoredChoice() {
        const stored = readChoice();
        if (stored && stored.value === 'granted') start();
        else if (active) stop();
        if (stored && banner) banner.hidden = true;
    }

    // "storage" fires only in the other tabs; the key is null when the whole storage is cleared.
    window.addEventListener('storage', (event) => {
        if (event.key === CONSENT_KEY || event.key === null) followStoredChoice();
    });
    // A page brought back by the browser's Back button did not receive the events in the meantime.
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) followStoredChoice();
    });

    document.addEventListener('DOMContentLoaded', () => {
        if (!choice) showBanner(null);
        document.querySelectorAll('[data-consent-open]').forEach((button) => {
            button.addEventListener('click', () => showBanner(button));
        });
    });
})();
