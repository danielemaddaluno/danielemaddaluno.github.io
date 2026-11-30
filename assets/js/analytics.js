/*
 * Google Analytics 4, loaded only after the visitor accepts the cookie banner
 * and only on the production hosts (local previews never send data).
 *
 * Exposes window.madxTrack(eventName, params) for custom events.
 * Any element with [data-consent-open] reopens the banner.
 */
(() => {
    'use strict';

    const GA_ID = 'G-R543R4KZJH';
    const PRODUCTION_HOSTS = ['madx.it', 'www.madx.it'];
    const CONSENT_KEY = 'madx:consent:v1';
    const CONSENT_MAX_AGE = 180 * 24 * 60 * 60 * 1000; // ask again after ~6 months
    const COOKIE_MAX_AGE = 395 * 24 * 60 * 60; // ~13 months, in seconds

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

    function readChoice() {
        try {
            const saved = JSON.parse(localStorage.getItem(CONSENT_KEY));
            if (saved && Date.now() - saved.time < CONSENT_MAX_AGE) return saved.value;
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

    function buildBanner() {
        const root = document.createElement('div');
        root.className = 'consent';
        root.setAttribute('role', 'region');
        root.setAttribute('aria-label', 'Cookie consent');
        root.hidden = true;
        root.innerHTML = `
            <p>With your consent this site uses Google Analytics cookies to count visits and see which pages are read.
            No ads, no profiling. <a href="privacy.html">Privacy</a></p>
            <div class="consent-actions">
                <button type="button" data-choice="denied">Decline</button>
                <button type="button" data-choice="granted">Accept</button>
            </div>`;
        root.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-choice]');
            if (!button) return;
            const value = button.dataset.choice;
            saveChoice(value);
            root.hidden = true;
            if (value === 'granted') start();
            else stop();
        });
        document.body.append(root);
        return root;
    }

    function showBanner() {
        banner = banner || buildBanner();
        banner.hidden = false;
    }

    const choice = readChoice();
    if (choice === 'granted') start();

    document.addEventListener('DOMContentLoaded', () => {
        if (choice === null) showBanner();
        document.querySelectorAll('[data-consent-open]').forEach((button) => {
            button.addEventListener('click', showBanner);
        });
    });
})();
