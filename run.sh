#!/bin/sh
# Serve the site locally at http://localhost:8080 (no build step needed).
# Opening index.html directly from disk works too.
#
#   ./run.sh                 only this computer can open it
#   ./run.sh 9000            on another port
#   ./run.sh 8080 0.0.0.0    also phones and computers on the same network, e.g. to try the site on a
#                            phone (they can then read the whole folder, .git included)
#
# It is the web server of Python plus one thing that it lacks and GitHub Pages has: sending only a part
# of a file (header "Range"). Without it a browser cannot jump to another point of a video.
cd "$(dirname "$0")" && exec python3 -c '
import http.server, os, re, sys

class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    left = None  # bytes still to send of the part asked for; None: the whole file

    def send_head(self):
        self.left = None
        asked = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", "").strip())
        path = self.translate_path(self.path)
        if not asked or not any(asked.groups()) or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        first, last = asked.groups()
        if first:
            start, end = int(first), min(int(last or size), size - 1)
        else:  # "-500": the last 500 bytes
            start, end = max(0, size - int(last)), size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        file = open(path, "rb")
        file.seek(start)
        self.left = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self.left))
        self.end_headers()
        return file

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def copyfile(self, source, output):
        try:
            if self.left is None:
                return super().copyfile(source, output)
            while self.left > 0:
                chunk = source.read(min(65536, self.left))
                if not chunk:
                    break
                output.write(chunk)
                self.left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True  # the browser has what it needs: normal with videos

port, address = int(sys.argv[1]), sys.argv[2]
try:
    with http.server.ThreadingHTTPServer((address, port), Handler) as server:
        print(f"http://localhost:{port} (Ctrl+C to stop)", flush=True)
        server.serve_forever()
except KeyboardInterrupt:
    pass
except OSError as error:
    sys.exit(f"Cannot use port {port}: {error.strerror}. Is it already running? Try another one: ./run.sh 9000")
' "${1:-8080}" "${2:-127.0.0.1}"
