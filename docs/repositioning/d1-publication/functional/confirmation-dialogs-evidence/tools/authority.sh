#!/usr/bin/env bash
# Read-only check that no authority is provisioned (GET only; the token is injected by the session proxy).
A=https://api.cloudflare.com/client/v4
ACC=$(curl -s $A/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
echo "## Authority resources ($(date -u +%Y-%m-%dT%H:%M:%SZ))"
curl -s "$A/accounts/$ACC/d1/database" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("D1 databases:", [x["name"] for x in d.get("result") or []] if d.get("success") else d.get("errors"))'
curl -s "$A/accounts/$ACC/workers/durable_objects/namespaces" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("Durable Object namespaces:", [(x["name"], x.get("script")) for x in d.get("result") or []] if d.get("success") else d.get("errors"))'
curl -s "$A/accounts/$ACC/workers/scripts" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("Worker scripts:", sorted(x["id"] for x in d.get("result") or []) if d.get("success") else d.get("errors"))'
curl -s "$A/accounts/$ACC/workers/domains" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("Custom domains:", sorted((x["hostname"], x["service"]) for x in d.get("result") or []) if d.get("success") else d.get("errors"))'
Z=$(curl -s "$A/zones?name=aesthetic-function.com" | python3 -c 'import json,sys; r=json.load(sys.stdin)["result"]; print(r[0]["id"] if r else "")')
curl -s "$A/zones/$Z/workers/routes" | python3 -c 'import json,sys; d=json.load(sys.stdin); print("Worker routes on the aesthetic-function.com zone:", [(x["pattern"], x.get("script")) for x in d.get("result") or []] if d.get("success") else d.get("errors"))'
for p in /api/authority /api/authority/health; do echo "$p $(curl -s -o /dev/null -w '%{http_code}' https://composer.aesthetic-function.com$p)"; done
