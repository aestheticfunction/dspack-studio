"""A6.3b: production and the authority's absence, read-only (GET only; the proxy authenticates). The account id is
written <account> in everything this prints."""
import json, subprocess, sys, datetime
def get(url, auth=True):
    args = ["curl", "-s", url] + (["-H", "Authorization: Bearer dummy"] if auth else [])
    return json.loads(subprocess.run(args, capture_output=True, text=True).stdout)
def status(url):
    return subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", url], capture_output=True, text=True).stdout
API = "https://api.cloudflare.com/client/v4"
acct = get(f"{API}/accounts")["result"][0]["id"]
red = lambda s: str(s).replace(acct, "<account>")
now = lambda: datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
S = f"{API}/accounts/{acct}/workers/scripts/dspack-studio-composer"
print(f"checked (UTC): {now()}")
print("## Deployments (newest first)")
deps = get(f"{S}/deployments")["result"]["deployments"]
for d in deps[:4]:
    print(d["id"], d["created_on"], d.get("source"), json.dumps(d.get("annotations", {})), [(v["version_id"], v["percentage"]) for v in d["versions"]])
print("## Recent versions (uploads)")
vers = get(f"{S}/versions")["result"]["items"]
for v in vers[:8]:
    print(v["id"][:8], v["metadata"]["created_on"], json.dumps(v.get("annotations", {})))
live = deps[0]["versions"][0]["version_id"]
d = get(f"{S}/versions/{live}")["result"]
b = [(x["name"], x["type"], x.get("text", "")) for x in d["resources"]["bindings"]]
s = d["resources"]["script_runtime"]
print(live, d["metadata"]["created_on"], json.dumps(d.get("annotations", {})), "bindings", b, "compat", s.get("compatibility_date"), s.get("compatibility_flags"), "handlers", d["resources"]["script"].get("handlers"))
print(f"## Authority resources ({now()})")
print("D1 databases:", [x["name"] for x in get(f"{API}/accounts/{acct}/d1/database")["result"]])
print("Durable Object namespaces:", [(x["name"], x.get("script")) for x in get(f"{API}/accounts/{acct}/workers/durable_objects/namespaces")["result"]])
print("Worker scripts:", sorted(x["id"] for x in get(f"{API}/accounts/{acct}/workers/scripts")["result"]))
print("Custom domains:", sorted((x["hostname"], x["service"]) for x in get(f"{API}/accounts/{acct}/workers/domains")["result"]))
zones = get(f"{API}/zones?name=aesthetic-function.com")["result"]
print("Worker routes on the aesthetic-function.com zone:", [(r["pattern"], r.get("script")) for r in get(f"{API}/zones/{zones[0]['id']}/workers/routes")["result"]] if zones else "zone not visible")
for p in ["/api/authority", "/api/authority/health"]:
    print(p, status(f"https://composer.aesthetic-function.com{p}"))
