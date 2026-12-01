/*
 * A tiny test harness in plain JavaScript, so the tests need nothing but a browser.
 *
 *   T.test('Suite', 'what it checks', () => { T.equal(actual, expected); });
 *   T.test('Suite', 'needs a server', async () => { ... }, { http: true });
 *
 * Tests marked { http: true } need the site served over HTTP (./run.sh): browsers block
 * fetch() and iframe access on file://. They are skipped, not failed, on file://.
 *
 * Results are shown on the page and also written as plain text into #report, with
 * <body data-status="pass|fail">, for tests/run.sh (headless Chrome).
 */
window.T = (() => {
    'use strict';

    const cases = [];

    class AssertionError extends Error {}

    function test(suite, name, fn, options = {}) {
        cases.push({ suite, name, fn, http: Boolean(options.http), live: Boolean(options.live) });
    }

    function assert(condition, message) {
        if (!condition) throw new AssertionError(message || 'assertion failed');
    }

    function equal(actual, expected, message) {
        const a = JSON.stringify(actual);
        const e = JSON.stringify(expected);
        if (a !== e) throw new AssertionError(`${message ? `${message}: ` : ''}expected ${e}, got ${a}`);
    }

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    async function waitFor(condition, message, timeout = 5000) {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            const value = condition();
            if (value) return value;
            await wait(50);
        }
        throw new AssertionError(`timed out waiting for ${message}`);
    }

    function skipReason(c) {
        if (c.http && location.protocol === 'file:') return 'needs HTTP: run ./run.sh and open /tests/';
        if (c.live && /(^|\.)madx\.it$/.test(location.hostname)) return 'not run on the live site';
        return null;
    }

    async function run() {
        const results = [];
        for (const c of cases) {
            const reason = skipReason(c);
            if (reason) {
                results.push({ ...c, status: 'skip', detail: reason });
                continue;
            }
            try {
                await c.fn();
                results.push({ ...c, status: 'pass' });
            } catch (err) {
                results.push({ ...c, status: 'fail', detail: err && err.message ? err.message : String(err) });
                console.error(`[test] ${c.suite} › ${c.name}`, err);
            }
        }
        render(results);
    }

    function render(results) {
        const count = (s) => results.filter((r) => r.status === s).length;
        const failed = count('fail');
        const summary = `${failed ? 'FAIL' : 'PASS'}: ${count('pass')} passed, ${failed} failed, ${count('skip')} skipped`;

        const list = document.getElementById('results');
        let suite = null;
        let ul = null;
        results.forEach((r) => {
            if (r.suite !== suite) {
                suite = r.suite;
                const h2 = document.createElement('h2');
                h2.textContent = suite;
                ul = document.createElement('ul');
                list.append(h2, ul);
            }
            const li = document.createElement('li');
            li.className = r.status;
            li.textContent = `${r.status.toUpperCase()}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`;
            ul.append(li);
        });

        document.getElementById('summary').textContent = summary;
        document.getElementById('summary').className = failed ? 'fail' : 'pass';
        document.title = summary;
        document.body.dataset.status = failed ? 'fail' : 'pass';
        document.getElementById('report').textContent = [summary]
            .concat(results.filter((r) => r.status !== 'pass')
                .map((r) => `${r.status.toUpperCase()}  ${r.suite} › ${r.name}${r.detail ? ` — ${r.detail}` : ''}`))
            .join('\n');
    }

    return { test, assert, equal, wait, waitFor, run, AssertionError };
})();
