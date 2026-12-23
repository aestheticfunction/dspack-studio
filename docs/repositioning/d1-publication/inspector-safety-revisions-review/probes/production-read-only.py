#!/usr/bin/env python3
"""Inspector Safety acceptance review: production, read only. GET requests only: the Cloudflare REST API for the Composer
Worker's deployments, versions and the serving version's bindings, the account's D1 databases and the Worker's custom
domains; then public GETs of the production hostname, whose every file is compared with a default artifact built here.
No account value is printed. (The earlier reviews' script, with the comparison against a built artifact added.)
Usage: production-read-only.py <scratch dir> <default artifact built from main> [<default artifact built from the head>]"""
import datetime, json, os, re, subprocess, sys
scratch = sys.argv[1]; arts = sys.argv[2:]; W = "dspack-studio-composer"
def raw(path):
    out = subprocess.run(["curl", "-sS", "-X", "GET", "-H", "Authorization: Bearer dummy", f"https://api.cloudflare.com/client/v4{path}"], capture_output=True, text=True, timeout=60).stdout
    return json.loads(out)
acct = raw("/accounts")["result"][0]["id"]
api = lambda path: raw(f"/accounts/{acct}{path}")
def get(url):
    p = subprocess.run(["curl", "-sS", "-o", f"{scratch}/body", "-w", "%{http_code} %{content_type}", url], capture_output=True, text=True, timeout=60)
    try: body = open(f"{scratch}/body", "rb").read()
    except OSError: body = b""
    return p.stdout or p.stderr.strip()[:120], body
print(f"Production, read only, through the Cloudflare REST API (GET requests only) on {datetime.datetime.now(datetime.timezone.utc):%Y-%m-%dT%H:%M:%SZ}")
print("No account identifier, token or other account value is recorded here. Only the Composer Worker is listed.\n")
d = api(f"/workers/scripts/{W}/deployments")["result"]["deployments"]
print(f"Worker {W}: deployments, newest first (id prefix, created, source, versions with percentage):")
for x in d[:4]: print(f"   {x['id'][:8]} {x['created_on']} {x.get('source')} {[(v['version_id'][:8], v['percentage']) for v in x['versions']]}")
v = api(f"/workers/scripts/{W}/versions?per_page=40")["result"]
v = v["items"] if isinstance(v, dict) else v
print(f"\nWorker {W}: versions, newest first (id prefix, number, created, alias / trigger / message):")
for x in v[:40]:
    a = {k.split('/')[-1]: val for k, val in (x.get("annotations") or {}).items() if k in ("workers/alias", "workers/triggered_by", "workers/message")}
    print(f"   {x['id'][:8]} {x.get('number')} {x['metadata']['created_on']} {a}")
serving = d[0]["versions"][0]["version_id"]
r = api(f"/workers/scripts/{W}/versions/{serving}")["result"]
res = r.get("resources", {})
print(f"\nThe serving version {serving[:8]}: created {r['metadata']['created_on']}; annotations {({k.split('/')[-1]: val for k, val in (r.get('annotations') or {}).items()})}")
print(f"   bindings (name, type, text for plain text): {sorted((b['name'], b['type'], b.get('text', '')) for b in res.get('bindings', []))}")
print(f"   compatibility date {res.get('script_runtime', {}).get('compatibility_date')}; handlers {res.get('script', {}).get('handlers')}")
print(f"\nD1 databases in the account: {len(api('/d1/database')['result'])}")
doms = api("/workers/domains")["result"]
mine = [(x['hostname'], x['environment']) for x in doms if x['service'] == W]
print(f"custom domains bound to {W}: {mine}")
KEY = re.compile(rb'(\$1\\?",\\?")[A-Za-z0-9_-]{21}(\\?")')
MARKERS = [b"cl-states__remove", b"cl-states__confirm", b"cl-withdraw__confirm", b"pg-halves", b"data-swapped", b"Really remove?", b"composer.experimental.workspace"]
if mine:
    host = mine[0][0]
    print("\nPublic GET requests to the production hostname (no credentials):")
    s, body = get(f"https://{host}/"); print(f"  GET / -> {s}")
    m = re.search(rb'/_next/static/([A-Za-z0-9_-]{21})/_buildManifest', body) or re.search(rb'"b":"([A-Za-z0-9_-]{21})"', body) or re.search(rb'\\"b\\":\\"([A-Za-z0-9_-]{21})\\"', body)
    served_id = m.group(1) if m else None
    print(f"  build id of the served page: {served_id.decode() if served_id else 'not found'}")
    for p in ("/api/authority", "/api/authority/health", "/api/models"):
        s, b = get(f"https://{host}{p}"); print(f"  GET {p} -> {s.split()[0] if s else s} {b.decode(errors='replace').strip()[:160]}")
    for art in arts:
        ids = [n for n in os.listdir(os.path.join(art, "_next", "static")) if n not in ("chunks", "css", "media")]
        bid = ids[0].encode()
        same = differ = missing = 0; notes = []; marks = {mk.decode(): 0 for mk in MARKERS}
        files = sorted(os.path.relpath(os.path.join(root, f), art) for root, _, fs in os.walk(art) for f in fs)
        # A chunk's name carries a hash of its content: the names the served page gives, by their stems.
        stem = lambda n: re.sub(r"[-.][0-9a-f]{16}(?=\.)", "", n)
        served = {stem(x.decode().lstrip("/")): x.decode().lstrip("/") for x in re.findall(rb'/_next/static/chunks/[A-Za-z0-9_./-]+?\.js', body)}
        HASHES = re.compile(rb"[0-9a-f]{16}")
        for rel in files:
            local = open(os.path.join(art, rel), "rb").read()
            url = rel.replace(bid.decode(), served_id.decode()) if served_id else rel
            # The page itself and the not-found page are served at their own addresses, not by file name.
            url = {"index.html": "", "404.html": "no-such-page-for-this-read"}.get(url, url)
            s, remote = get(f"https://{host}/{url}")
            renamed = ""
            if s.startswith("404") and stem(rel) in served and rel.endswith(".js"):
                renamed = f" (served as {served[stem(rel)]})"; s, remote = get(f"https://{host}/{served[stem(rel)]}")
            if not (s.startswith("200") or (rel == "404.html" and s.startswith("404"))): missing += 1; notes.append(f"{rel}: {s.split()[0]}"); continue
            for mk in MARKERS: marks[mk.decode()] += mk in remote
            norm = lambda x, i: HASHES.sub(b"HASH", KEY.sub(rb"\1KEY\2", x.replace(i, b"BUILD")))
            if norm(local, bid) == norm(remote, served_id or b""): same += 1; notes.append(f"{rel}{renamed}: the same") if renamed else None
            else:
                x, y = norm(local, bid), norm(remote, served_id or b""); i = 0
                while i < min(len(x), len(y)) and x[i] == y[i]: i += 1
                j = 0
                while j < min(len(x), len(y)) - i and x[-1 - j] == y[-1 - j]: j += 1
                differ += 1; notes.append(f"{rel}{renamed}: differs ({len(local)} bytes here, {len(remote)} served; differing span {len(x) - i - j} here, {len(y) - i - j} served, from byte {i}: here {x[i:i + 60]!r} served {y[i:i + 60]!r})")
        print(f"\n  Every file of the default artifact built here at {os.path.basename(art)} ({len(files)} files), fetched from production:")
        print(f"    identical but for the build id, the per-build keys and the content hashes in chunk names: {same}; differing: {differ}; not served: {missing}")
        for n in notes[:12]: print(f"    {n}")
        print(f"    served files that carry each phrase: {marks}")
