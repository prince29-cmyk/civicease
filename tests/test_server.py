"""Run: python -m unittest discover -s tests -p "test_*.py"  (from the civicease folder)"""
import json, sys, tempfile, threading, unittest, urllib.request, urllib.error
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server  # noqa: E402


def good(sid, dist="madurai", eligible=("pmkisan", "cmchis"), applied=("pmkisan",)):
    return {"sid": sid, "dist": dist, "age": "30-44", "g": "f", "cat": "bc", "area": "rural", "occ": "farmer",
            "inc": "low", "eligible": list(eligible), "applied": list(applied), "nat": 12}


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        server.Handler.store = server.Store(Path(cls.tmp.name) / "t.db")
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown(); cls.srv.server_close()
        server.Handler.store.db.close(); cls.tmp.cleanup()

    def setUp(self):
        with server.Handler.store.db as db:
            db.execute("DELETE FROM visits"); db.execute("DELETE FROM elig"); db.execute("DELETE FROM feedback")

    def req(self, path, body=None, headers=None):
        data = None if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
        r = urllib.request.Request(self.base + path, data=data, headers={"Content-Type": "application/json", **(headers or {})})
        try:
            with urllib.request.urlopen(r) as resp:
                txt = resp.read()
                return resp.status, json.loads(txt) if txt else None
        except urllib.error.HTTPError as e:
            return e.code, None

    def test_ping_and_static(self):
        self.assertEqual(self.req("/api/ping"), (200, {"civicease": True}))
        with urllib.request.urlopen(self.base + "/index.html") as r:
            self.assertIn(b"CivicEase", r.read())

    def test_private_files_not_served(self):
        for p in ("/server.py", "/data/coverage.db", "/tests/test_server.py", "/tools/seed.js", "/.github/workflows/test.yml"):
            self.assertEqual(self.req(p)[0], 404, p)

    def test_report_and_stats(self):
        for i in range(4):
            self.assertEqual(self.req("/api/report", good(f"sid-0000{i}"))[0], 204)
        code, s = self.req("/api/stats")
        self.assertEqual(code, 200)
        self.assertEqual(s["visits"], 4)
        self.assertEqual(s["pairs"], 8)
        self.assertEqual(s["applied_pairs"], 4)
        self.assertAlmostEqual(s["reach"], 0.5)
        d = next(x for x in s["districts"] if x["dist"] == "madurai")
        self.assertEqual((d["visits"], d["applied"], d["hidden"]), (4, 4, False))
        pk = next(x for x in s["schemes"] if x["id"] == "pmkisan")
        self.assertEqual((pk["eligible"], pk["applied"]), (4, 4))

    def test_same_visit_is_updated_not_duplicated(self):
        self.req("/api/report", good("sid-aaaaaaaa"))
        self.req("/api/report", good("sid-aaaaaaaa", eligible=("oap",), applied=()))
        rows = server.Handler.store.q("SELECT scheme FROM elig WHERE sid='sid-aaaaaaaa'")
        self.assertEqual(rows, [("oap",)])
        self.assertEqual(server.Handler.store.q("SELECT COUNT(*) FROM visits")[0][0], 1)

    def test_small_counts_hidden(self):
        self.req("/api/report", good("sid-bbbbbbbb", dist="theni"))
        self.req("/api/report", good("sid-cccccccc", dist="theni"))
        s = self.req("/api/stats")[1]
        self.assertIsNone(s["visits"])
        d = next(x for x in s["districts"] if x["dist"] == "theni")
        self.assertTrue(d["hidden"]); self.assertIsNone(d["visits"]); self.assertIsNone(d["reach"])

    def test_invalid_reports_rejected(self):
        bad = [
            {**good("sid-dddddddd"), "dist": "atlantis"},
            {**good("sid-dddddddd"), "eligible": ["not-a-scheme"]},
            {**good("sid-dddddddd"), "name": "Ravi", "age": "41"},
            {**good("x")},
            {**good("sid-dddddddd"), "eligible": "pmkisan"},
            ["not", "an", "object"],
        ]
        for b in bad:
            self.assertEqual(self.req("/api/report", b)[0], 400, b)
        self.assertEqual(self.req("/api/report", b"{oops")[0], 400)
        self.assertEqual(self.req("/api/report", b"x" * 9000)[0], 413)
        self.assertEqual(server.Handler.store.q("SELECT COUNT(*) FROM visits")[0][0], 0)

    def test_applied_must_be_eligible(self):
        self.req("/api/report", good("sid-eeeeeeee", eligible=("oap",), applied=("oap", "pmkisan")))
        self.assertEqual(server.Handler.store.q("SELECT scheme, applied FROM elig WHERE sid='sid-eeeeeeee'"), [("oap", 1)])

    def test_cross_site_post_refused(self):
        code, _ = self.req("/api/report", good("sid-ffffffff"), {"Origin": "https://evil.example"})
        self.assertEqual(code, 403)

    def test_forget(self):
        self.req("/api/report", good("sid-gggggggg"))
        self.assertEqual(self.req("/api/forget", {"sid": "sid-gggggggg"})[0], 204)
        self.assertEqual(server.Handler.store.q("SELECT COUNT(*) FROM visits")[0][0], 0)

    def test_demo_filter_and_district_filter(self):
        st = server.Handler.store
        for i in range(3):
            st.save(server.clean_report(good(f"demo-00000{i}", dist="salem")), demo=1)
        self.assertIsNone(self.req("/api/stats?demo=0")[1]["visits"])
        self.assertEqual(self.req("/api/stats?demo=1")[1]["visits"], 3)
        s = self.req("/api/stats?dist=salem")[1]
        self.assertEqual((s["visits"], s["dist"], s["districts"]), (3, "salem", []))
        self.assertEqual(self.req("/api/stats?dist=atlantis")[0], 400)


    def test_feedback_saved_and_masked(self):
        code, _ = self.req("/api/feedback", {"sid": "abcdefgh-1", "scheme": "pmkisan", "name": "PM-KISAN", "reason": "benefit",
                                             "note": "Amount is now 9000. My Aadhaar 1234 5678 9012, call 9876543210 or a@b.com"})
        self.assertEqual(code, 204)
        code, body = self.req("/api/feedback")
        item = body["items"][0]
        self.assertEqual((item["name"], item["reason"], item["count"]), ("PM-KISAN", "benefit", 1))
        note = item["notes"][0]
        self.assertIn("9000", note)
        for secret in ("1234 5678 9012", "9876543210", "a@b.com"):
            self.assertNotIn(secret, note)

    def test_feedback_rejects_bad_input(self):
        for body in ({"sid": "abcdefgh-1", "name": "X scheme", "reason": "spam"},
                     {"sid": "bad", "name": "X scheme", "reason": "other"},
                     {"sid": "abcdefgh-1", "scheme": "nosuch", "name": "X scheme", "reason": "other"},
                     {"sid": "abcdefgh-1", "name": "", "reason": "other"}):
            self.assertEqual(self.req("/api/feedback", body)[0], 400, body)

    def test_feedback_limit_per_visit(self):
        for i in range(server.MAX_REPORTS_PER_VISIT):
            self.assertEqual(self.req("/api/feedback", {"sid": "abcdefgh-2", "name": f"Scheme {i}", "reason": "link"})[0], 204)
        self.assertEqual(self.req("/api/feedback", {"sid": "abcdefgh-2", "name": "One more", "reason": "link"})[0], 429)


if __name__ == "__main__":
    unittest.main()
