#!/bin/sh
# Serve the site locally at http://localhost:3000 (no build step needed).
# Opening index.html directly from disk works too.
#
#   ./run.sh                 only this computer can open it
#   ./run.sh 8080            on another port
#   ./run.sh 3000 0.0.0.0    also phones and computers on the same network, e.g. to try the site on a
#                            phone (they can then read the whole folder, .git included)
cd "$(dirname "$0")" && exec python3 -m http.server "${1:-3000}" --bind "${2:-127.0.0.1}"
