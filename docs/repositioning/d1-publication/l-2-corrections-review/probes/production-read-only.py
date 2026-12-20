#!/usr/bin/env python3
"""L-2 targeted review: production, read only. GET requests only: the Cloudflare REST API for the Composer Worker's
deployments and versions, the account's D1 databases and the Worker's custom domains; then public GETs of the
production hostname. No account value is printed. Usage: production-read-only.py <file holding the /accounts answer> <scratch dir>"""
import datetime, json, re, subprocess, sys
acct = json.load(open(sys.argv[1]))["result"][0]["id"]; W = "dspack-studio-composer"; scratch = sys.argv[2]
def api(path):
    out = subprocess.run(["curl", "-sS", "-X", "GET", "-H", "Authorization: Bearer dummy", f"https://api.cloudflare.com/client/v4/accounts/{acct}{path}"], capture_output=True, text=True, timeout=60).stdout
    return json.loads(out)
def get(url):
    p = subprocess.run(["curl", "-sS", "-o", f"{scratch}/body", "-w", "%{http_code} %{content_type}", url], capture_output=True, text=True, timeout=60)
    return p.stdout, open(f"{scratch}/body", "rb").read()
print(f"Production, read only, through the Cloudflare REST API (GET requests only) on {datetime.datetime.now(datetime.timezone.utc):%Y-%m-%dT%H:%MZ}")
print("No account identifier, token or other account value is recorded here. Only the Composer Worker is listed.\n")
d = api(f"/workers/scripts/{W}/deployments")["result"]["deployments"]
print(f"Worker {W}: deployments, newest first (id prefix, created, versions with percentage):")
for x in d[:4]: print(f"   {x['id'][:8]} {x['created_on']} {[(v['version_id'][:8], v['percentage']) for v in x['versions']]}")
v = api(f"/workers/scripts/{W}/versions")["result"]["items"]
print(f"\nWorker {W}: versions, newest first (id prefix, number, created, annotations):")
for x in v[:8]:
    a = {k: val for k, val in (x.get("annotations") or {}).items() if k in ("workers/alias", "workers/triggered_by")}
    print(f"   {x['id'][:8]} {x['number']} {x['metadata']['created_on']} {a}")
print(f"\nD1 databases in the account: {len(api('/d1/database')['result'])}")
doms = api("/workers/domains")["result"]
print(f"custom domains bound to {W}: {[(x['hostname'], x['environment']) for x in doms if x['service'] == W]}")
host = next(x["hostname"] for x in doms if x["service"] == W)
print("\nPublic GET requests to the production hostname (no credentials):")
s, body = get(f"https://{host}/"); print(f"  GET / -> {s}")
scripts = sorted(set(re.findall(rb'(?:src|href)="(/_next/static/[^"]+\.js)"', body)))
n = sum(b"is not authorized now" in get(f"https://{host}{p.decode()}")[1] for p in scripts)
for p in ("/api/authority", "/api/authority/health"):
    s, b = get(f"https://{host}{p}"); print(f"  GET {p} -> {s.split()[0]} {b.decode().strip()[:80]}")
print(f"  scripts referenced by the served page: {len(scripts)} fetched; carrying the L-2 refusal sentence ('is not authorized now'): {n}")
print("  (only the scripts the page references directly were fetched; lazily loaded chunks were not)")
