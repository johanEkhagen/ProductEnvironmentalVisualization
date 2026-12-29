"""Visar hemsidan på en lokal webbadress så att YouTube-filmerna fungerar. Startas via start-site.bat."""
import shutil
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # ändringar syns direkt vid omladdning
        super().end_headers()

    def copyfile(self, source, outputfile):
        shutil.copyfileobj(source, outputfile, 16384)  # större bitar kan fastna i Windows, då saknas bilder

    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    allow_reuse_address = False


handler = partial(Handler, directory=str(Path(__file__).resolve().parent / "docs"))
try:
    server = Server(("127.0.0.1", 8000), handler)
except OSError:  # porten är upptagen, ta en ledig
    server = Server(("127.0.0.1", 0), handler)
url = f"http://localhost:{server.server_port}/"
print(f"Hemsidan visas på {url}\nLåt fönstret vara öppet. Stäng det när du är klar.", flush=True)
if "--no-browser" not in sys.argv:
    webbrowser.open(url)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
