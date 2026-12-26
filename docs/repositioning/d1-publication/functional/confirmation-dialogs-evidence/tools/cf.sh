#!/bin/bash
# Read-only Cloudflare snapshot of the production Worker (GET only; the token is injected by the session proxy).
ACC=$(curl -s https://api.cloudflare.com/client/v4/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
B=https://api.cloudflare.com/client/v4/accounts/$ACC/workers/scripts/dspack-studio-composer
echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "## Deployments (newest first)"
curl -s $B/deployments | python3 -c '
import json,sys
for d in json.load(sys.stdin)["result"]["deployments"][:4]: print(d["id"], d["created_on"], d.get("source"), json.dumps(d.get("annotations",{})), [(v["version_id"], v["percentage"]) for v in d["versions"]])'
echo "## Recent versions (uploads)"
curl -s "$B/versions?per_page=8" | python3 -c '
import json,sys
r=json.load(sys.stdin)["result"]; items=r["items"] if isinstance(r,dict) else r
for v in items[:8]: print(v["id"][:8], v["metadata"]["created_on"], json.dumps(v.get("annotations",{})))'
for V in "$@"; do
curl -s "$B/versions/$V" | python3 -c '
import json,sys
v=json.load(sys.stdin)["result"]; r=v.get("resources",{})
print(v["id"], v["metadata"]["created_on"], json.dumps(v.get("annotations",{})), "bindings", sorted((b["name"], b["type"], b.get("text","")) for b in r.get("bindings",[])), "compat", r.get("script_runtime",{}).get("compatibility_date"), r.get("script_runtime",{}).get("compatibility_flags"), "handlers", r.get("script",{}).get("handlers"))'
done
