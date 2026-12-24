#!/usr/bin/env python3
"""Review of Project Deletion Safety: production, read only. GET requests only, and nothing is pressed there.
1. The Cloudflare REST API: the Composer Worker's deployments, versions and the serving version's bindings; how many D1
   databases the account has; the custom domains bound to this Worker. No account value is printed, and no other Worker.
2. Public GETs of the production hostname: every file the page names, its SHA-256, and each compared with the default
   artifact built in this review from main and from the head, and with the candidate's two recorded readings.
Usage: production-read-only.py <scratch dir> <main default artifact> <head default artifact> <served-before-sha256.txt> <served-after-sha256.txt>"""
import datetime, hashlib, json, os, re, subprocess, sys
scratch, main, head, rec_before, rec_after = sys.argv[1:6]; W = "dspack-studio-composer"
def raw(path):
    out = subprocess.run(["curl", "-sS", "-X", "GET", "-H", "Authorization: Bearer dummy", f"https://api.cloudflare.com/client/v4{path}"], capture_output=True, text=True, timeout=60).stdout
    return json.loads(out)
def get(url, *more):
    p = subprocess.run(["curl", "-sS", "-X", "GET", *more, "-o", f"{scratch}/body", "-w", "%{http_code}", url], capture_output=True, text=True, timeout=60)
    try: body = open(f"{scratch}/body", "rb").read()
    except OSError: body = b""
    return (p.stdout or p.stderr.strip()[:160]), body
sha = lambda b: hashlib.sha256(b).hexdigest()
now = lambda: f"{datetime.datetime.now(datetime.timezone.utc):%Y-%m-%dT%H:%M:%SZ}"
print(f"Production, read only (GET requests only), {now()}")
print("No account identifier, token or other account value is recorded here. Only the Composer Worker is listed.\n")
try:
    acct = raw("/accounts")["result"][0]["id"]
    api = lambda path: raw(f"/accounts/{acct}{path}")
    d = api(f"/workers/scripts/{W}/deployments")["result"]["deployments"]
    print(f"Worker {W}: deployments, newest first (id prefix, created, source, versions with percentage):")
    for x in d[:4]: print(f"   {x['id'][:8]} {x['created_on']} {x.get('source')} {[(v['version_id'][:8], v['percentage']) for v in x['versions']]}")
    v = api(f"/workers/scripts/{W}/versions?per_page=30")["result"]; v = v["items"] if isinstance(v, dict) else v
    print(f"\nWorker {W}: versions, newest first (id prefix, number, created, alias / trigger):")
    for x in v[:14]:
        a = {k.split('/')[-1]: val for k, val in (x.get("annotations") or {}).items() if k in ("workers/alias", "workers/triggered_by")}
        print(f"   {x['id'][:8]} {x.get('number')} {x['metadata']['created_on']} {a}")
    serving = d[0]["versions"][0]["version_id"]
    r = api(f"/workers/scripts/{W}/versions/{serving}")["result"]; res = r.get("resources", {})
    print(f"\nThe serving version {serving[:8]}: created {r['metadata']['created_on']}")
    print(f"   bindings (name, type, text for plain text): {sorted((b['name'], b['type'], b.get('text', '')) for b in res.get('bindings', []))}")
    print(f"   compatibility date {res.get('script_runtime', {}).get('compatibility_date')}; handlers {res.get('script', {}).get('handlers')}")
    latest = v[0]["id"]
    if latest != serving:
        lr = api(f"/workers/scripts/{W}/versions/{latest}")["result"].get("resources", {})
        print(f"   the latest upload {latest[:8]} (not deployed): HOSTED_AI {[b.get('text') for b in lr.get('bindings', []) if b['name'] == 'HOSTED_AI']}")
    print(f"\nD1 databases in the account: {len(api('/d1/database')['result'])}")
    doms = api("/workers/domains")["result"]
    print(f"custom domains bound to {W}: {[(x['hostname'], x['environment']) for x in doms if x['service'] == W]}")
except Exception as e:
    print(f"The Cloudflare API could not be read here: {type(e).__name__}: {str(e)[:200]}")
host = "composer.aesthetic-function.com"
print(f"\nPublic GET requests to https://{host} (no credentials), {now()}:")
s, index = get(f"https://{host}/"); print(f"  GET / -> {s}, {len(index)} bytes")
for p in ("/api/models", "/api/authority", "/api/authority/health"):
    s, b = get(f"https://{host}{p}"); print(f"  GET {p} -> {s} {b.decode(errors='replace').strip()[:120] if s == '200' else ''}")
m = re.search(rb'/_next/static/([A-Za-z0-9_-]{21})/_buildManifest', index) or re.search(rb'\\?"b\\?":\\?"([A-Za-z0-9_-]{21})\\?"', index)
bid = m.group(1).decode() if m else None
print(f"  build id of the served page: {bid}")
def tree(root):
    out = {}
    for d_, _, ns in os.walk(root):
        for n in ns: out[os.path.relpath(os.path.join(d_, n), root)] = open(os.path.join(d_, n), "rb").read()
    return out
M, H = tree(main), tree(head)
idof = lambda t: next(re.match(r'_next/static/([^/]+)/_buildManifest\.js', p).group(1) for p in t if p.endswith('_buildManifest.js'))
stem = lambda p, i: re.sub(r'([-.])[0-9a-f]{16}(\.(?:js|css))$', r'\1HASH\2', p.replace(i, 'BUILDID'))
# What the served page names, and what main's artifact has (with the served build id): the union is asked for.
named = set(x.decode().lstrip('/') for x in re.findall(rb'/_next/static/[A-Za-z0-9_./-]+?\.(?:js|css|woff2)', index))
# A hashed name the served page gives stands for this build's file of the same stem; other paths are asked for as they are.
served_stems = {stem(p, bid or ''): p for p in named}
paths = sorted(named | {served_stems.get(stem(p, idof(M)), p.replace(idof(M), bid or 'none')) for p in M})
served = {}
for p in paths:
    s, b = get(f"https://{host}/{'' if p == 'index.html' else p}")
    if s == "200": served[p] = b
    else: print(f"  GET /{p} -> {s}")
print(f"  files served with 200: {len(served)}")
def recorded(f):
    out = {}
    for line in open(f, encoding='utf-8'):
        mm = re.match(r'([0-9a-f]{64})\s+(\S.*)$', line.strip())
        if mm: out[mm.group(2).strip()] = mm.group(1)
    return out
# A page asked for as a browser asks (Accept: text/html, redirects followed) is served with more in it than the file the
# artifact holds (8,258 bytes, not 7,891, for the index): the candidate's readings recorded that form, so it is read too.
as_browser = {}
for p in ("index.html", "404.html"):
    s2, b2 = get(f"https://{host}/{'' if p == 'index.html' else p}", "-L", "-H", "Accept: text/html")
    if s2 in ("200", "404"): as_browser[p] = b2; print(f"  GET /{'' if p == 'index.html' else p} as a browser asks -> {s2}, {len(b2)} bytes, sha256 {sha(b2)}")
for label, f in (("before", rec_before), ("after", rec_after)):
    rec = recorded(f)
    hit = sum(1 for p, b in served.items() if sha(b) in rec.values())
    mine = set(sha(b) for b in served.values()) | set(sha(b) for b in as_browser.values())
    print(f"  of the {len(rec)} files of the candidate's reading '{label}', by SHA-256: {len(set(rec.values()) & mine)} are served now unchanged; not found now: {sorted(p for p, h in rec.items() if h not in mine) or 'none'}")
for label, T in (("main", M), ("the head", H)):
    byname = {stem(p, idof(T)): (p, b) for p, b in T.items()}
    same = differ = absent = 0; diff = []
    for p, b in served.items():
        k = stem(p, bid or '')
        if k not in byname: absent += 1; continue
        q, mine = byname[k]
        if mine == b and os.path.basename(q) == os.path.basename(p): same += 1
        else: differ += 1; diff.append(f"{p} ({len(b)} bytes) and this review's {os.path.basename(q)} ({len(mine)} bytes)")
    print(f"\n  Against the default artifact built here from {label}: {same} served files are byte-identical under the same name; {differ} differ; {absent} have no counterpart")
    for x in diff: print(f"     differs: {x}")
views = [(p, b) for p, b in served.items() if b"project-delete-confirm-" in b]
for p, b in views:
    print(f"\n  The served chunk that holds the Projects page: {p}, sha256 {sha(b)}")
    print(f"     'Really remove?' (main's confirmation) occurs {b.count(b'Really remove?')} times; the head's question 'Remove this project?' {b.count(b'Remove this project?')} times")
    for label, T in (("main", M), ("the head", H)):
        print(f"     identical to the chunk of the same stem built here from {label}: {any(x == b for q, x in T.items() if stem(q, idof(T)) == stem(p, bid or ''))}")
with open(os.path.join(scratch, "served-sha256.txt"), "w") as out:
    for p in sorted(served): out.write(f"{sha(served[p])}  {p}\n")
    for p in sorted(as_browser): out.write(f"{sha(as_browser[p])}  {p} (as a browser asks)\n")
print(f"\n  SHA-256 of all {len(served)} served files written beside this reading.")
