#!/usr/bin/env python3
"""Interaction-readiness review (the Recovery UX review's script; the phrases looked for are this increment's): production, read only. GET requests only: the Cloudflare REST API for the Composer Worker's
deployments, versions and the serving version's bindings, the account's D1 databases and the Worker's custom domains;
then public GETs of the production hostname. No account value is printed.
Usage: production-read-only.py <scratch dir>"""
import datetime, json, re, subprocess, sys
scratch = sys.argv[1]; W = "dspack-studio-composer"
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
v = api(f"/workers/scripts/{W}/versions?per_page=12")["result"]
v = v["items"] if isinstance(v, dict) else v
print(f"\nWorker {W}: versions, newest first (id prefix, number, created, alias / trigger / message):")
for x in v[:12]:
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
if mine:
    host = mine[0][0]
    print("\nPublic GET requests to the production hostname (no credentials):")
    s, body = get(f"https://{host}/"); print(f"  GET / -> {s}")
    scripts = sorted(set(re.findall(rb'(?:src|href)="(/_next/static/[^"]+\.js)"', body)))
    words = [b"check for unfinished restores", b"scrollPaddingBottom", b"What is shown below may be out of date", b"Finish restoring", b"Restore a copy"]
    hits = {w.decode(): 0 for w in words}
    for p in scripts:
        b = get(f"https://{host}{p.decode()}")[1]
        for w in words: hits[w.decode()] += w in b
    for p in ("/api/authority", "/api/authority/health", "/api/models"):
        s, b = get(f"https://{host}{p}"); print(f"  GET {p} -> {s.split()[0] if s else s} {b.decode(errors='replace').strip()[:160]}")
    print(f"  scripts referenced by the served page: {len(scripts)} fetched; how many carry each phrase: {hits}")
    print("  (only the scripts the page references directly were fetched; lazily loaded chunks were not)")
