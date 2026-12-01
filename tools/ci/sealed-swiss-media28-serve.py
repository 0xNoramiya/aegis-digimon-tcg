import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


class _Static(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = unquote(urlsplit(path).path)
        base = Path(os.environ['SWISS_DIST']).resolve()
        relative = path.lstrip('/')
        if path.startswith('/assets/card-images/'):
            relative = path.removeprefix('/assets/card-images/')
            if not re.fullmatch(r'[A-Za-z0-9_-]+\.webp', relative):
                return str(base / 'not-found')
            base = (Path(os.environ['SWISS_MEDIA_OUT']) / 'card-images').resolve()
        target = (base / relative).resolve()
        if not target.is_relative_to(base):
            return str(base / 'not-found')
        if not target.is_file() and '.' not in target.name:
            target = base / 'index.html'
        return str(target)

    def log_message(self, *_args):
        return


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 4175), _Static).serve_forever()
