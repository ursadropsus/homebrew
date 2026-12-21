"""Local dev server for Homebrew. Standard library only.

Serves the project root on http://127.0.0.1:8420 (localhost only), with caching
disabled so edits show up on reload, and correct MIME types for JS modules
(Windows' registry sometimes maps .js to text/plain, which breaks ES modules).

    .venv\\Scripts\\python tools\\serve.py [port]
"""
import functools
import http.server
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8420


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
        ".wasm": "application/wasm",
        ".svg": "image/svg+xml",
        ".wav": "audio/wav",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # the studio asks for dozens of files at once; the default queue of 5 makes Windows refuse some, and a picture stays broken
    request_queue_size = 128


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    with Server(("127.0.0.1", PORT), handler) as httpd:
        print(f"Serving {ROOT} at http://127.0.0.1:{PORT}/", flush=True)
        httpd.serve_forever()
