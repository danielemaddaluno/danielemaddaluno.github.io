#!/bin/sh
# Serve the site locally at http://localhost:3000 (no build step needed).
# Opening index.html directly from disk works too.
cd "$(dirname "$0")" && exec python3 -m http.server "${1:-3000}"
