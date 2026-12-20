#!/usr/bin/env python3
"""REVIEW-ONLY. Public GET requests to the production site (no credentials, no writes): status of a few paths, and
a search of the index and every static file it references for A6.3b's words, including the sentence correction F-3
added. Usage: public-get.py > out.txt"""
import re, subprocess, datetime
BASE = "https://composer.aesthetic-function.com"
def get(path):
    r = subprocess.run(["curl", "-sS", "-o", "-", "-w", "\n%{http_code}", "-A", "review-readout", BASE + path], capture_output=True)
    body, _, code = r.stdout.rpartition(b"\n")
    return int(code or 0), body
print(f"Public GET requests to production, {datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}")
for p in ["/", "/api/authority", "/api/authority/health", "/api/models"]:
    code, body = get(p); print(f"GET {p} -> {code} ({len(body)} bytes)")
    if p == "/api/models": print("   body:", body.decode(errors="replace")[:80])
code, index = get("/")
names = sorted(set(re.findall(rb'(_next/static/[A-Za-z0-9_\-./\[\]()%]+\.(?:js|css))', index)))
files = {"index": index}
for n in names:
    c, b = get("/" + n.decode()); files[n.decode()] = b if c == 200 else b""
print(f"index references {len(names)} static files; fetched {sum(1 for k, v in files.items() if v)} files in all")
WORDS = ["save-copy-dialog", "save-blocked-alert", "what-arrived", "restore-rows", "composer.experimental.restore.", "composer.experimental.workspace.", "Save a copy", "Restore a copy", "Finish restoring", "-screens-and-journeys", "The restore stopped because of a problem Composer didn", "expected-missing"]
for w in WORDS: print(f"  {w:58} files containing it: {sum(1 for v in files.values() if w.encode() in v)}")
