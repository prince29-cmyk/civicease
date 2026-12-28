"""CivicEase server: serves the site and keeps anonymous coverage counts for the dashboard.

Python standard library only.

  python server.py                   # http://127.0.0.1:8765
  python server.py --port 9000
  python server.py --seed 800        # add 800 synthetic demo records (marked as demo)
  python server.py --clear-demo      # remove the demo records

What is stored, only for visitors who tick "Share anonymous counts":
district, age group, gender, community, rural or urban, job type, income band
(low/mid/high), which hand-checked schemes match, which were marked applied,
and the day. No name, exact age, exact income, documents, IP address or time of day.

"Report a problem" on a scheme card stores the scheme, a reason and a short note (long numbers
and e-mail addresses in the note are masked), shown on the dashboard so the data can be fixed.
"""
import argparse, datetime, json, random, re, sqlite3, subprocess, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
SCHEME_IDS = re.findall(r"\{id: '(\w+)'", (ROOT / "core.js").read_text(encoding="utf8"))
DISTRICTS = re.findall(r"\['([a-z]+)','[A-Z]", (ROOT / "parser.js").read_text(encoding="utf8"))
MIN_CELL = 3  # counts below this are hidden so nobody can be picked out

ENUMS = {
    "dist": set(DISTRICTS) | {"", "other"},
    "age": {"", "0-17", "18-29", "30-44", "45-59", "60+"},
    "g": {"", "f", "m", "t"},
    "cat": {"gen", "bc", "mbc", "sc", "st", "min"},
    "area": {"rural", "urban"},
    "occ": {"", "farmer", "agrilab", "fisher", "labour", "domestic", "vendor", "artisan", "business",
            "private", "govt", "student", "homemaker", "unemployed", "retired"},
    "inc": {"", "low", "mid", "high"},
}
SID = re.compile(r"^[A-Za-z0-9-]{8,40}$")
REASONS = {"elig", "benefit", "link", "closed", "other"}
MAX_REPORTS_PER_VISIT = 20


class Store:
    def __init__(self, path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.lock = threading.Lock()
        with self.lock:
            self.db.executescript("""
              CREATE TABLE IF NOT EXISTS visits (sid TEXT PRIMARY KEY, day TEXT, dist TEXT, age TEXT, g TEXT, cat TEXT,
                area TEXT, occ TEXT, inc TEXT, nat INTEGER, demo INTEGER DEFAULT 0);
              CREATE TABLE IF NOT EXISTS elig (sid TEXT, scheme TEXT, applied INTEGER, PRIMARY KEY (sid, scheme));
              CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, day TEXT, sid TEXT, scheme TEXT, name TEXT, reason TEXT, note TEXT);
            """)

    def save(self, r, demo=0):
        with self.lock, self.db:
            self.db.execute("INSERT OR REPLACE INTO visits VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                            (r["sid"], r.get("day") or datetime.date.today().isoformat(), r["dist"], r["age"], r["g"],
                             r["cat"], r["area"], r["occ"], r["inc"], r["nat"], demo))
            self.db.execute("DELETE FROM elig WHERE sid=?", (r["sid"],))
            self.db.executemany("INSERT INTO elig VALUES (?,?,?)",
                                [(r["sid"], s, int(s in r["applied"])) for s in r["eligible"]])

    def forget(self, sid):
        with self.lock, self.db:
            self.db.execute("DELETE FROM visits WHERE sid=?", (sid,))
            self.db.execute("DELETE FROM elig WHERE sid=?", (sid,))

    def clear_demo(self):
        with self.lock, self.db:
            self.db.execute("DELETE FROM elig WHERE sid IN (SELECT sid FROM visits WHERE demo=1)")
            n = self.db.execute("DELETE FROM visits WHERE demo=1").rowcount
        return n

    def add_feedback(self, f):
        with self.lock, self.db:
            if self.db.execute("SELECT COUNT(*) FROM feedback WHERE sid=?", (f["sid"],)).fetchone()[0] >= MAX_REPORTS_PER_VISIT:
                return False
            self.db.execute("INSERT INTO feedback (day, sid, scheme, name, reason, note) VALUES (?,?,?,?,?,?)",
                            (datetime.date.today().isoformat(), f["sid"], f["scheme"], f["name"], f["reason"], f["note"]))
        return True

    def feedback(self):
        rows = self.q("SELECT name, scheme, reason, COUNT(*), MAX(day) FROM feedback GROUP BY name, reason ORDER BY COUNT(*) DESC, MAX(day) DESC LIMIT 100")
        out = []
        for name, scheme, reason, n, last in rows:
            notes = [r[0] for r in self.q("SELECT note FROM feedback WHERE name=? AND reason=? AND note<>'' ORDER BY id DESC LIMIT 3", (name, reason))]
            out.append({"name": name, "scheme": scheme, "reason": reason, "count": n, "last": last, "notes": notes})
        return {"items": out}

    def q(self, sql, args=()):
        with self.lock:
            return self.db.execute(sql, args).fetchall()

    def stats(self, demo=True, dist=None):
        w, a = ["1=1"], []
        if not demo:
            w.append("v.demo=0")
        if dist:
            w.append("v.dist=?"); a.append(dist)
        W = " AND ".join(w)
        hide = lambda n: n if n >= MIN_CELL else None

        visits, elig_people, applied_people = self.q(f"""
          SELECT COUNT(DISTINCT v.sid), COUNT(DISTINCT e.sid), COUNT(DISTINCT CASE WHEN e.applied=1 THEN e.sid END)
          FROM visits v LEFT JOIN elig e ON e.sid=v.sid WHERE {W}""", a)[0]
        pairs, applied_pairs = self.q(f"SELECT COUNT(e.sid), COALESCE(SUM(e.applied),0) FROM visits v JOIN elig e ON e.sid=v.sid WHERE {W}", a)[0]

        districts = []
        if not dist:
            for d, n, ep, pr, ap in self.q(f"""
              SELECT v.dist, COUNT(DISTINCT v.sid), COUNT(DISTINCT e.sid), COUNT(e.sid), COALESCE(SUM(e.applied),0)
              FROM visits v LEFT JOIN elig e ON e.sid=v.sid WHERE {W} GROUP BY v.dist""", a):
                ok = n >= MIN_CELL and pr >= MIN_CELL
                districts.append({"dist": d or "", "visits": hide(n), "eligible_people": ep if ok else None,
                                  "pairs": pr if ok else None, "applied": ap if ok else None,
                                  "reach": round(ap / pr, 4) if ok and pr else None, "hidden": not ok})

        schemes = []
        for s, n, ap in self.q(f"""SELECT e.scheme, COUNT(*), SUM(e.applied) FROM visits v JOIN elig e ON e.sid=v.sid
                                  WHERE {W} GROUP BY e.scheme ORDER BY COUNT(*) DESC""", a):
            ok = n >= MIN_CELL
            schemes.append({"id": s, "eligible": n if ok else None, "applied": ap if ok else None,
                            "reach": round(ap / n, 4) if ok else None, "hidden": not ok})

        gaps = []
        for d, s, n, ap in self.q(f"""SELECT v.dist, e.scheme, COUNT(*), SUM(e.applied) FROM visits v JOIN elig e ON e.sid=v.sid
                                     WHERE {W} AND v.dist NOT IN ('', 'other') GROUP BY v.dist, e.scheme
                                     HAVING COUNT(*) >= {max(MIN_CELL, 5)} ORDER BY (COUNT(*) - SUM(e.applied)) DESC,
                                     (1.0 * SUM(e.applied) / COUNT(*)) ASC LIMIT 8""", a):
            gaps.append({"dist": d, "id": s, "eligible": n, "applied": ap, "reach": round(ap / n, 4)})

        groups = {}
        for col in ("g", "age", "area", "cat"):
            rows = []
            for k, n, pr, ap in self.q(f"""SELECT v.{col}, COUNT(DISTINCT v.sid), COUNT(e.sid), COALESCE(SUM(e.applied),0)
                                          FROM visits v LEFT JOIN elig e ON e.sid=v.sid WHERE {W} GROUP BY v.{col}""", a):
                ok = n >= MIN_CELL and pr >= MIN_CELL
                rows.append({"k": k, "visits": hide(n), "reach": round(ap / pr, 4) if ok and pr else None})
            groups[col] = rows

        demo_n = self.q("SELECT COUNT(*) FROM visits WHERE demo=1")[0][0]
        real_n = self.q("SELECT COUNT(*) FROM visits WHERE demo=0")[0][0]
        small = visits < MIN_CELL
        return {
            "min_cell": MIN_CELL, "demo_records": demo_n, "real_records": real_n, "include_demo": demo, "dist": dist or "",
            "visits": hide(visits), "eligible_people": None if small else elig_people,
            "applied_people": None if small else applied_people,
            "pairs": None if small else pairs, "applied_pairs": None if small else applied_pairs,
            "reach": round(applied_pairs / pairs, 4) if pairs and not small else None,
            "districts": districts, "schemes": schemes, "gaps": gaps, "groups": groups,
        }


def clean_text(v, n):
    """Printable text only, single spaces, at most n characters."""
    v = re.sub(r"[\x00-\x1f\x7f]+", " ", str(v or ""))
    return re.sub(r"\s+", " ", v).strip()[:n]


def mask(note):
    """Hide things a person might type by mistake: long numbers (Aadhaar, phone, account) and e-mail addresses."""
    note = re.sub(r"\S+@\S+", "[e-mail removed]", note)
    return re.sub(r"\d[\d\s-]{4,}\d", lambda m: "[number removed]" if len(re.sub(r"\D", "", m.group())) >= 6 else m.group(), note)


def clean_feedback(data):
    if not isinstance(data, dict):
        return None
    sid, scheme, reason = str(data.get("sid", "")), str(data.get("scheme", "")), str(data.get("reason", ""))
    name = clean_text(data.get("name"), 160)
    if not SID.match(sid) or reason not in REASONS or len(name) < 2 or (scheme and scheme not in SCHEME_IDS):
        return None
    return {"sid": sid, "scheme": scheme, "name": name, "reason": reason, "note": mask(clean_text(data.get("note"), 300))}


def clean_report(data):
    """Return a validated record, or None. Anything unexpected is rejected."""
    if not isinstance(data, dict) or not SID.match(str(data.get("sid", ""))):
        return None
    r = {"sid": data["sid"]}
    for k, allowed in ENUMS.items():
        v = data.get(k, "")
        if not isinstance(v, str) or v not in allowed:
            return None
        r[k] = v
    elig, app = data.get("eligible", []), data.get("applied", [])
    if not (isinstance(elig, list) and isinstance(app, list) and len(elig) <= len(SCHEME_IDS) and len(app) <= len(SCHEME_IDS)):
        return None
    if not all(isinstance(s, str) and s in SCHEME_IDS for s in elig + app):
        return None
    r["eligible"] = sorted(set(elig))
    r["applied"] = sorted(set(app) & set(elig))
    nat = data.get("nat", 0)
    r["nat"] = nat if isinstance(nat, int) and 0 <= nat <= 5000 else 0
    return r


class Handler(SimpleHTTPRequestHandler):
    store: Store = None

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/" not in (args[0] if args else ""):
            super().log_message(fmt, *args)

    def json(self, code, obj=None):
        body = b"" if obj is None else json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        if obj is not None:
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/ping":
            return self.json(200, {"civicease": True})
        if u.path == "/api/stats":
            qs = parse_qs(u.query)
            dist = qs.get("dist", [""])[0]
            if dist and dist not in ENUMS["dist"]:
                return self.json(400, {"error": "unknown district"})
            return self.json(200, self.store.stats(demo=qs.get("demo", ["1"])[0] != "0", dist=dist or None))
        if u.path == "/api/feedback":
            return self.json(200, self.store.feedback())
        # Never serve the database, the server code, tests, or hidden folders.
        p = u.path.lower()
        if p.startswith(("/data", "/tests", "/tools", "/.")) or p.endswith((".py", ".db", ".json")) and p != "/package.json":
            return self.json(404, {"error": "not found"})
        return super().do_GET()

    def do_POST(self):
        u = urlparse(self.path)
        origin = self.headers.get("Origin")
        if origin and urlparse(origin).netloc != self.headers.get("Host"):
            return self.json(403, {"error": "cross-site request"})
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > 8192:
            return self.json(413, {"error": "too large"})
        try:
            data = json.loads(self.rfile.read(n))
        except (ValueError, UnicodeDecodeError):
            return self.json(400, {"error": "bad json"})
        if u.path == "/api/report":
            r = clean_report(data)
            if not r:
                return self.json(400, {"error": "invalid report"})
            self.store.save(r)
            return self.json(204)
        if u.path == "/api/feedback":
            f = clean_feedback(data)
            if not f:
                return self.json(400, {"error": "invalid report"})
            if not self.store.add_feedback(f):
                return self.json(429, {"error": "too many reports"})
            return self.json(204)
        if u.path == "/api/forget":
            sid = str(data.get("sid", "")) if isinstance(data, dict) else ""
            if not SID.match(sid):
                return self.json(400, {"error": "invalid sid"})
            self.store.forget(sid)
            return self.json(204)
        return self.json(404, {"error": "not found"})


def seed(store, n):
    """Synthetic demo records: real eligibility from core.js for random profiles, made-up 'applied' rates."""
    out = subprocess.run(["node", str(ROOT / "tools" / "seed.js"), str(n)], capture_output=True, text=True, check=True, encoding="utf8").stdout
    rng = random.Random(7)
    # Each district and scheme gets its own made-up uptake rate, so the demo shows variation.
    d_rate = {d: rng.uniform(0.2, 0.75) for d in DISTRICTS}
    s_rate = {s: rng.uniform(0.3, 1.0) for s in SCHEME_IDS}
    today = datetime.date.today()
    for i, line in enumerate(out.splitlines()):
        r = json.loads(line)
        r["sid"] = f"demo-{i:06d}"
        r["day"] = (today - datetime.timedelta(days=rng.randrange(60))).isoformat()
        r["applied"] = [s for s in r["eligible"] if rng.random() < d_rate.get(r["dist"], 0.4) * s_rate[s]]
        if clean_report({**r}) is None:
            raise SystemExit(f"seed produced an invalid record: {r}")
        store.save(clean_report(r), demo=1)
    return n


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--db", default=str(ROOT / "data" / "coverage.db"))
    ap.add_argument("--seed", type=int, metavar="N")
    ap.add_argument("--clear-demo", action="store_true")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    store = Store(Path(args.db))
    if args.clear_demo:
        print(f"Removed {store.clear_demo()} demo records.")
        return
    if args.seed:
        print(f"Added {seed(store, args.seed)} demo records.")
        return
    Handler.store = store
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"CivicEase running at http://{args.host}:{args.port}/  (dashboard: /dashboard.html)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
