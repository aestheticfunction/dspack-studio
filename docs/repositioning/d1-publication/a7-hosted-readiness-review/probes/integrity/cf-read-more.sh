#!/bin/bash
# More read-only GETs: the bindings of each recent version of the public Worker, DNS records and Worker routes that name
# "pilot", secrets in the account's secrets store (names only). Usage: cf-read-more.sh <raw dir of cf-read.sh>
RAW=$1; API=https://api.cloudflare.com/client/v4
ACC=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["result"][0]["id"])' "$RAW/accounts.json")
B=$API/accounts/$ACC/workers/scripts/dspack-studio-composer
echo "checked (UTC): $(date -u +%FT%TZ)"
echo "## each of the ten newest versions of dspack-studio-composer: bindings, handlers, compatibility date"
for V in $(python3 -I -c 'import json,sys; r=json.load(open(sys.argv[1]))["result"]; print(" ".join(x["id"] for x in (r["items"] if isinstance(r,dict) else r)[:10]))' "$RAW/versions.json"); do
  curl -s -X GET "$B/versions/$V" -o "$RAW/version-$V.json"
  python3 -I - "$RAW/version-$V.json" <<'PY'
import json, sys
v = json.load(open(sys.argv[1]))["result"]; r = v.get("resources", {})
print("  ", v["id"], "number", v.get("number"), v["metadata"].get("created_on"), json.dumps(v.get("annotations", {}).get("workers/alias", "(no alias: main)")),
      "bindings", sorted((b["name"], b["type"], b.get("text", "")) for b in r.get("bindings", [])),
      "compat", r.get("script_runtime", {}).get("compatibility_date"), "handlers", r.get("script", {}).get("handlers"), "script etag", (r.get("script", {}).get("etag") or "")[:16])
PY
done
ZID=$(grep ' aesthetic-function.com$' "$RAW/zone-ids.txt" | cut -d' ' -f1)
curl -s -X GET "$API/zones/$ZID/dns_records?per_page=200" -o "$RAW/dns.json"
curl -s -X GET "$API/zones/$ZID/workers/routes" -o "$RAW/routes.json"
curl -s -X GET "$API/accounts/$ACC/access/apps" -o "$RAW/access-apps.json"
python3 -I - "$RAW" <<'PY'
import json, sys, os
raw = sys.argv[1]
d = json.load(open(os.path.join(raw, "dns.json")))
if d.get("success"):
    recs = d["result"]; print("## DNS records of aesthetic-function.com:", len(recs), "records; names:", sorted({(x["name"], x["type"]) for x in recs if x["type"] in ("A","AAAA","CNAME")}))
    print("   records whose name contains 'pilot':", [(x["name"], x["type"]) for x in recs if "pilot" in x["name"]])
else: print("## DNS records: not readable", str(d.get("errors"))[:160])
r = json.load(open(os.path.join(raw, "routes.json")))
print("## Worker routes on the zone:", [(x.get("pattern"), x.get("script")) for x in (r.get("result") or [])] if r.get("success") else ("not readable", str(r.get("errors"))[:160]))
a = json.load(open(os.path.join(raw, "access-apps.json")))
print("## Access applications (name, domain, self_hosted_domains):", [(x.get("name"), x.get("domain"), x.get("self_hosted_domains")) for x in (a.get("result") or [])])
PY
