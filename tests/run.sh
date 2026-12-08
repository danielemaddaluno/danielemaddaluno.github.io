#!/bin/sh
# Runs the browser tests headlessly and prints the result; exits 1 if any test fails.
# Needs python3 and Google Chrome (or Chromium). Set CHROME=/path/to/chrome to choose one.
#
# The tests themselves are plain HTML/JS: you can also run ./run.sh and open
# http://localhost:3000/tests/ in any browser.
set -eu

cd "$(dirname "$0")/.."
PORT="${PORT:-3999}"

if [ -z "${CHROME:-}" ]; then
    for candidate in \
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
        "/Applications/Chromium.app/Contents/MacOS/Chromium" \
        google-chrome google-chrome-stable chromium chromium-browser; do
        if [ -x "$candidate" ] || command -v "$candidate" >/dev/null 2>&1; then
            CHROME="$candidate"
            break
        fi
    done
fi
if [ -z "${CHROME:-}" ]; then
    echo "Chrome/Chromium not found: set CHROME=/path/to/chrome, or open http://localhost:3000/tests/ after ./run.sh" >&2
    exit 2
fi

python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
PROFILE="$(mktemp -d)"
trap 'kill "$SERVER" 2>/dev/null || true; rm -rf "$PROFILE"' EXIT INT TERM
sleep 1

DOM="$("$CHROME" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
    --user-data-dir="$PROFILE" --virtual-time-budget=30000 \
    --dump-dom "http://127.0.0.1:$PORT/tests/" 2>/dev/null)"

REPORT="$(printf '%s\n' "$DOM" | awk '/<pre id="report">/ { f = 1 } f { print } f && /<\/pre>/ { exit }' \
    | sed -e 's/.*<pre id="report">//' -e 's/<\/pre>.*//' \
    -e 's/&lt;/</g' -e 's/&gt;/>/g' -e 's/&quot;/"/g' -e 's/&amp;/\&/g')"

if [ -z "$REPORT" ]; then
    echo "No test report: the test page did not finish (open http://localhost:3000/tests/ to see why)." >&2
    exit 1
fi
printf '%s\n' "$REPORT"
printf '%s\n' "$DOM" | grep -q 'data-status="pass"'
