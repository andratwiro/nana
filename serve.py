# Nana: a shared, live log for caring for a newborn (feeds, nappies, notes, vitamin D, weights, heights).
# stdlib only, one SQLite file. There is no login: anyone who can reach it can read and change the log.
#
# Settings (environment): NANA_NAME (shown in the app, default "Nana"), NANA_PREFIX (URL path it lives under,
# e.g. "/nana"; default none), NANA_HOST (default 127.0.0.1), NANA_PORT (default 8141), NANA_DATA (default ./data),
# NANA_AVATAR (a folder outside the repo with your own avatar.png and/or icon-180/192/512.png; default none).
#
# Events: {id, kind: feed|diaper|note|vitd|weight|height, start (ms epoch), end (ms|null), data (json)}.
#   feed.data   = {segs: [{t, side: L|R, pos: normal|estirada|rugby}]}   end null = feeding now
#   diaper.data = {pee: bool, poo: bool, pee_dark?: bool, color?: str, note?: str}
#   note.data   = {tags: [str], temp?: number, text?: str}
#   vitd.data   = {}
#   weight.data = {g: grams, birth?: true, where?: str}   start = when weighed; the ONE birth entry dates the baby's age
#   height.data = {cm: number (0.1 cm), where?: str}      length lying down, as the pediatrician measures it
# POST api/feed/start {"side": "next"} picks the other side from the last feed (phone shortcuts, Siri).
# Live: GET /api/stream is SSE; every write bumps a version and each client refetches /api/state.
# POST api/outfit {hat, suit, specs} = what the pixel baby wears, shared by every phone: data/outfit.json, not the log.
#   day (the same three) = her last everyday pieces, for when a festa ends.
# GET festes-own.js = data/festes.js if there is one (the family's own festes, docs/pixel.md; it runs in the page), else nothing.
# GET api/sleep = data/sleep.json if there is one (the Son tab's reading list; the page escapes every field), else {}.
import html, json, os, re, sqlite3, threading, time, shutil, uuid, glob
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, "www")
DATA = os.environ.get("NANA_DATA", os.path.join(HERE, "data"))
PORT = int(os.environ.get("NANA_PORT", "8141"))
HOST = os.environ.get("NANA_HOST", "127.0.0.1")
PREFIX = os.environ.get("NANA_PREFIX", "").rstrip("/")
NAME = os.environ.get("NANA_NAME", "Nana")
AVATAR = os.environ.get("NANA_AVATAR", "")
OWN = {"avatar.png", "icon-180.png", "icon-192.png", "icon-512.png"}  # what NANA_AVATAR may replace

def own(name):  # the NANA_AVATAR copy of a picture, if there is one
    f = os.path.join(AVATAR, name)
    return f if AVATAR and name in OWN and os.path.isfile(f) else None
os.makedirs(os.path.join(DATA, "backups"), exist_ok=True)
DB = os.path.join(DATA, "nana.db")

lock = threading.Lock()
cond = threading.Condition(lock)
version = [0]

def db():
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    return c

with db() as c:
    c.execute("PRAGMA journal_mode=WAL")
    c.execute("""CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, kind TEXT NOT NULL, start INTEGER NOT NULL,
                 end INTEGER, data TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL, updated INTEGER NOT NULL)""")
    c.execute("CREATE INDEX IF NOT EXISTS ev_start ON events(start)")

KINDS = {"feed", "diaper", "note", "vitd", "weight", "height"}
SIDES = {"L", "R"}
POSES = {"normal", "estirada", "rugby"}

def now_ms(): return int(time.time() * 1000)

def row(r): return {"id": r["id"], "kind": r["kind"], "start": r["start"], "end": r["end"], "data": json.loads(r["data"])}

def backup_daily():
    day = time.strftime("%Y-%m-%d")
    dst = os.path.join(DATA, "backups", f"nana-{day}.db")
    if os.path.exists(dst) or not os.path.exists(DB): return
    src = sqlite3.connect(DB); out = sqlite3.connect(dst)
    with out: src.backup(out)
    src.close(); out.close()
    for old in sorted(glob.glob(os.path.join(DATA, "backups", "nana-*.db")))[:-60]: os.remove(old)

def bump():
    with cond:
        version[0] += 1
        cond.notify_all()

def state():
    with db() as c:
        evs = [row(r) for r in c.execute("SELECT * FROM events ORDER BY start DESC")]
    return {"version": version[0], "now": now_ms(), "events": evs, "outfit": outfit()}

def outfit():
    try:
        with open(os.path.join(DATA, "outfit.json"), encoding="utf-8") as f: o = json.load(f)
        return o if isinstance(o, dict) else None
    except (OSError, ValueError):
        return None

def save_outfit(body):  # names only; the page knows the pieces and falls back on one it doesn't
    def pieces(d):
        o = {k: d.get(k) for k in ("hat", "suit", "specs")} if isinstance(d, dict) else {}
        if not o or not all(isinstance(v, str) and re.fullmatch(r"[a-z]{1,20}", v) for v in o.values()): raise Bad("bad outfit")
        return o
    o = pieces(body)
    day = body["day"] if "day" in body else (outfit() or {}).get("day")  # what she goes back to when a festa's clothes are put away
    if day is not None: o["day"] = pieces(day)
    f = os.path.join(DATA, "outfit.json")
    with lock:
        with open(f + ".tmp", "w", encoding="utf-8") as fh: json.dump(o, fh)
        os.replace(f + ".tmp", f)

def sleep_list():  # the family's own sleep reading list (Son > Cursos), optional, next to the log: data/sleep.json
    try:
        with open(os.path.join(DATA, "sleep.json"), encoding="utf-8") as f: o = json.load(f)
        return o if isinstance(o, dict) else {}
    except (OSError, ValueError):
        return {}

def own_festes():
    try:
        with open(os.path.join(DATA, "festes.js"), "rb") as f: return f.read()
    except OSError:
        return b""

class Bad(Exception): pass

def clean_ts(v, name):
    if not isinstance(v, (int, float)) or v < 1.7e12 or v > now_ms() + 3600_000: raise Bad(f"bad {name}")
    return int(v)

def check_data(kind, d):
    if not isinstance(d, dict): raise Bad("bad data")
    if kind == "feed":
        segs = d.get("segs")
        if not isinstance(segs, list) or not segs: raise Bad("feed needs segs")
        for s in segs:
            if s.get("side") not in SIDES or s.get("pos") not in POSES: raise Bad("bad seg")
            s["t"] = clean_ts(s.get("t"), "seg t")
        segs.sort(key=lambda s: s["t"])
        return {"segs": [{"t": s["t"], "side": s["side"], "pos": s["pos"]} for s in segs]}
    if kind == "diaper":
        o = {"pee": bool(d.get("pee")), "poo": bool(d.get("poo"))}
        if not (o["pee"] or o["poo"]): raise Bad("pee or poo")
        if d.get("pee_dark"): o["pee_dark"] = True
        if isinstance(d.get("color"), str) and d["color"]: o["color"] = d["color"][:20]
        if isinstance(d.get("note"), str) and d["note"].strip(): o["note"] = d["note"].strip()[:500]
        return o
    if kind == "note":
        o = {"tags": [str(t)[:20] for t in (d.get("tags") or [])][:10]}
        if isinstance(d.get("temp"), (int, float)) and 30 <= d["temp"] <= 45: o["temp"] = round(float(d["temp"]), 1)
        if isinstance(d.get("text"), str) and d["text"].strip(): o["text"] = d["text"].strip()[:1000]
        if not o["tags"] and "text" not in o and "temp" not in o: raise Bad("empty note")
        return o
    if kind == "weight":
        g = d.get("g")
        if not isinstance(g, (int, float)) or not 1000 <= g <= 25000: raise Bad("weight in grams, 1000-25000")
        o = {"g": int(g)}
        if d.get("birth"): o["birth"] = True
        if isinstance(d.get("where"), str) and d["where"].strip(): o["where"] = d["where"].strip()[:60]
        return o
    if kind == "height":
        cm = d.get("cm")
        if not isinstance(cm, (int, float)) or isinstance(cm, bool) or not 30 <= cm <= 130: raise Bad("height in cm, 30-130")
        o = {"cm": round(float(cm), 1)}
        if isinstance(d.get("where"), str) and d["where"].strip(): o["where"] = d["where"].strip()[:60]
        return o
    return {}

def running_feed(c):
    r = c.execute("SELECT * FROM events WHERE kind='feed' AND end IS NULL ORDER BY start DESC LIMIT 1").fetchone()
    return row(r) if r else None

def one_birth(c, data, eid=None):
    if data.get("birth") and c.execute("SELECT 1 FROM events WHERE kind='weight' AND json_extract(data,'$.birth') AND id!=?",
                                       (eid or "",)).fetchone():
        raise Bad("there is already a birth weight")

def next_side(c):
    r = c.execute("SELECT data FROM events WHERE kind='feed' ORDER BY start DESC LIMIT 1").fetchone()
    return "L" if not r else ("R" if json.loads(r["data"])["segs"][-1]["side"] == "L" else "L")

def act(path, body):
    """Writes. Feed actions are done here so two phones can't race each other into two open feeds."""
    t = now_ms()
    with lock, db() as c:
        backup_daily()
        if path == "/api/feed/start":
            back = int(body.get("back_min") or 0)
            if not 0 <= back <= 180: raise Bad("bad back_min")
            side = body.get("side"); pos = body.get("pos") or "normal"
            if side == "next": side = next_side(c)
            if side not in SIDES or pos not in POSES: raise Bad("bad side/pos")
            cur = running_feed(c)
            if cur:  # someone already started one: treat as a switch
                return act_switch(c, cur, side, cur["data"]["segs"][-1]["pos"], t)
            start = t - back * 60000
            eid = uuid.uuid4().hex[:12]
            c.execute("INSERT INTO events VALUES(?,?,?,?,?,?,?)", (eid, "feed", start, None,
                      json.dumps({"segs": [{"t": start, "side": side, "pos": pos}]}), t, t))
            return eid
        if path == "/api/feed/switch":
            cur = running_feed(c)
            if not cur: raise Bad("no feed running")
            last = cur["data"]["segs"][-1]
            return act_switch(c, cur, body.get("side") or last["side"], body.get("pos") or last["pos"], t)
        if path == "/api/feed/stop":
            cur = running_feed(c)
            if not cur: return None
            end = t - int(body.get("back_min") or 0) * 60000
            end = max(end, cur["data"]["segs"][-1]["t"])
            c.execute("UPDATE events SET end=?, updated=? WHERE id=?", (end, t, cur["id"]))
            return cur["id"]
        if path == "/api/events":  # create
            kind = body.get("kind")
            if kind not in KINDS or kind == "feed": raise Bad("bad kind")
            start = clean_ts(body.get("start") or t, "start")
            data = check_data(kind, body.get("data") or {})
            if kind == "weight": one_birth(c, data)
            if kind == "vitd":
                day0 = body.get("day_start")
                if isinstance(day0, (int, float)) and c.execute(
                        "SELECT 1 FROM events WHERE kind='vitd' AND start>=? AND start<?", (day0, day0 + 86400_000)).fetchone():
                    return None
            eid = uuid.uuid4().hex[:12]
            c.execute("INSERT INTO events VALUES(?,?,?,?,?,?,?)", (eid, kind, start, None, json.dumps(data), t, t))
            return eid
        if path.startswith("/api/events/"):  # update (edit) or delete
            eid = path.rsplit("/", 1)[1]
            r = c.execute("SELECT * FROM events WHERE id=?", (eid,)).fetchone()
            if not r: raise Bad("gone")
            if body.get("delete"):
                c.execute("DELETE FROM events WHERE id=?", (eid,)); return eid
            ev = row(r)
            data = check_data(ev["kind"], body["data"]) if "data" in body else ev["data"]
            if ev["kind"] == "weight": one_birth(c, data, eid)
            start = clean_ts(body["start"], "start") if "start" in body else ev["start"]
            end = ev["end"]
            if "end" in body: end = None if body["end"] is None else clean_ts(body["end"], "end")
            if ev["kind"] == "feed":
                segs = data["segs"]
                if "start" in body: segs[0]["t"] = start  # moving the start moves the first segment's start
                if len(segs) > 1 and segs[0]["t"] > segs[1]["t"]: raise Bad("starts after a switch")
                start = segs[0]["t"]
                if end is not None and end < segs[-1]["t"]: raise Bad("ends before last switch")
                if end is None and c.execute("SELECT 1 FROM events WHERE kind='feed' AND end IS NULL AND id!=?", (eid,)).fetchone():
                    raise Bad("another feed is running")
            c.execute("UPDATE events SET start=?, end=?, data=?, updated=? WHERE id=?", (start, end, json.dumps(data), t, eid))
            return eid
        raise Bad("no such action")

def act_switch(c, cur, side, pos, t):
    if side not in SIDES or pos not in POSES: raise Bad("bad side/pos")
    segs = cur["data"]["segs"]
    if segs[-1]["side"] == side and segs[-1]["pos"] == pos: return cur["id"]
    if t - segs[-1]["t"] < 20000: segs[-1] = {"t": segs[-1]["t"], "side": side, "pos": pos}  # a quick fix of a mis-tap
    else: segs.append({"t": t, "side": side, "pos": pos})
    c.execute("UPDATE events SET data=?, updated=? WHERE id=?", (json.dumps({"segs": segs}), t, cur["id"]))
    return cur["id"]

TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"}

class H(BaseHTTPRequestHandler):
    server_version = "nana"; sys_version = ""
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass

    def route(self):
        p = self.path.split("?")[0]
        if p.startswith(PREFIX): p = p[len(PREFIX):]
        return p or "/"

    def send(self, code, body, ctype="application/json", extra=None):
        b = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-cache"); self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in (extra or {}).items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)

    def do_GET(self):
        p = self.route()
        if p == "/api/state": return self.send(200, state())
        if p == "/api/stream": return self.stream()
        if p == "/api/sleep": return self.send(200, sleep_list())
        if p == "/festes-own.js": return self.send(200, own_festes(), TYPES[".js"])
        if p == "/": p = "/index.html"
        f = own(p.lstrip("/")) or os.path.normpath(os.path.join(WWW, p.lstrip("/")))
        if not (f.startswith(WWW + os.sep) or own(p.lstrip("/"))) or not os.path.isfile(f) or "/." in p:
            return self.send(404, b"not found", "text/plain")
        with open(f, "rb") as fh: data = fh.read()
        if f.endswith(".html"):  # the app's name: NANA_NAME; the header shows your own avatar.png, or the pixel baby in what she wears
            name = html.escape(NAME)
            head = f'<img class="avatar" src="avatar.png" alt="{name}">' if own("avatar.png") else '<canvas id="face" class="avatar" width="32" height="32"></canvas>'
            data = data.replace(b"{{HEAD}}", head.encode()).replace(b"{{NAME}}", name.encode())
        elif f.endswith(".webmanifest"): data = data.replace(b"{{NAME}}", json.dumps(NAME)[1:-1].encode())
        self.send(200, data, TYPES.get(os.path.splitext(f)[1], "application/octet-stream"))

    def do_POST(self):
        p = self.route()
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 20000: raise Bad("too big")
            body = json.loads(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict): raise Bad("bad body")
            eid = save_outfit(body) if p == "/api/outfit" else act(p, body)
        except (Bad, ValueError, KeyError, TypeError) as e:
            return self.send(400, {"error": str(e)})
        bump()
        self.send(200, {"ok": True, "id": eid, **state()})

    def stream(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream"); self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Accel-Buffering", "no"); self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        seen = -1
        try:
            while True:
                with cond:
                    if version[0] == seen: cond.wait(25)
                    v = version[0]
                msg = f"data: {v}\n\n" if v != seen else ": ping\n\n"
                seen = v
                self.wfile.write(msg.encode()); self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass

class S(ThreadingHTTPServer):
    daemon_threads = True

if __name__ == "__main__":
    S((HOST, PORT), H).serve_forever()
