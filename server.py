"""Sirve el panel y guarda los JSON de data/."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
ACCOUNTS = DATA / "accounts.json"
PANELS = DATA / "panels.json"
PORT = 8780


def read_json(path, fallback):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return fallback


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, payload, status=200):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def read_body(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b""
        if not raw:
            return None
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        if self.path.split("?", 1)[0] == "/api/state":
            self.send_json({
                "accounts": read_json(ACCOUNTS, []),
                "panels": read_json(PANELS, {}),
            })
            return
        super().do_GET()

    def do_PUT(self):
        path = self.path.split("?", 1)[0]
        try:
            body = self.read_body()
        except json.JSONDecodeError:
            self.send_json({"error": "JSON inválido"}, 400)
            return
        if path == "/api/accounts":
            if not isinstance(body, list):
                self.send_json({"error": "Se esperaba una lista"}, 400)
                return
            write_json(ACCOUNTS, body)
            self.send_json({"ok": True})
            return
        prefix = "/api/panels/"
        if path.startswith(prefix):
            panel_id = path[len(prefix):]
            if not panel_id or not panel_id.replace("-", "").replace("_", "").isalnum():
                self.send_json({"error": "Id inválido"}, 400)
                return
            if not isinstance(body, dict):
                self.send_json({"error": "Se esperaba un objeto"}, 400)
                return
            panels = read_json(PANELS, {})
            if not isinstance(panels, dict):
                panels = {}
            panels[panel_id] = body
            write_json(PANELS, panels)
            self.send_json({"ok": True})
            return
        self.send_json({"error": "No encontrado"}, 404)

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print("BetOnWin en http://127.0.0.1:%s" % PORT)
    server.serve_forever()
