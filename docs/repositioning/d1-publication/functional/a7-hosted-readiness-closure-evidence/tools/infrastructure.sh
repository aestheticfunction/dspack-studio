#!/usr/bin/env bash
# Read-only (GET) look for anything of the pilot at Cloudflare, and for any charge. The account id is replaced.
A=https://api.cloudflare.com/client/v4; ACC=$(curl -s $A/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])'); Z=$(curl -s "$A/zones?name=aesthetic-function.com" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
show() { curl -s "$2" | python3 -c '
import json,sys
d=json.load(sys.stdin); r=d.get("result")
print(sys.argv[1]+":", eval(sys.argv[2]) if d.get("success") else ("not readable", [e.get("message") for e in d.get("errors",[])]))' "$1" "$3"; }
show "AI gateways" "$A/accounts/$ACC/ai-gateway/gateways" '[x["id"] for x in r]'
show "Access applications" "$A/accounts/$ACC/access/apps" '[(x.get("name"),x.get("domain")) for x in r]'
show "Durable Object namespaces" "$A/accounts/$ACC/workers/durable_objects/namespaces" '[x["name"] for x in r]'
show "D1 databases" "$A/accounts/$ACC/d1/database" '[x["name"] for x in r]'
show "Worker scripts" "$A/accounts/$ACC/workers/scripts" 'sorted(x["id"] for x in r)'
show "Worker custom domains" "$A/accounts/$ACC/workers/domains" 'sorted((x["hostname"],x["service"]) for x in r)'
show "DNS records naming the pilot" "$A/zones/$Z/dns_records?per_page=500" '[(x["name"],x["type"]) for x in r if "pilot" in x["name"]]'
show "Credit balance (cents)" "$A/accounts/$ACC/ai-gateway/billing/credit-balance" 'r.get("balance")'
for g in $(curl -s "$A/accounts/$ACC/ai-gateway/gateways" | python3 -c 'import json,sys; print(" ".join(x["id"] for x in json.load(sys.stdin)["result"]))'); do
 curl -s "$A/accounts/$ACC/ai-gateway/gateways/$g/logs?per_page=1&order_by=created_at&order_by_direction=desc" | python3 -c '
import json,sys
d=json.load(sys.stdin); r=d.get("result") or []; print("gateway log rows:", d.get("result_info",{}).get("total_count"), "newest:", r[0]["created_at"] if r else None)'
done
for p in "" /api/models /api/propose; do echo "GET https://pilot.aesthetic-function.com$p: $(curl -s -o /dev/null -w '%{http_code}' https://pilot.aesthetic-function.com$p)"; done
for p in /api/pilot /api/pilot/status /api/session; do echo "GET https://composer.aesthetic-function.com$p: $(curl -s -o /dev/null -w '%{http_code}' https://composer.aesthetic-function.com$p)"; done
