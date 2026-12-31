#!/bin/bash
# Read-only Cloudflare snapshot (GET only; the session's proxy adds the credential). Raw answers go to <raw dir>, which is
# NOT kept as evidence (they hold the account id); the summary on stdout names no account id. Usage: cf-read.sh <raw dir>
RAW=$1; API=https://api.cloudflare.com/client/v4
get() { curl -s -X GET "$API$1" -o "$RAW/$2"; }
get /accounts accounts.json
ACC=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["result"][0]["id"])' "$RAW/accounts.json")
A=/accounts/$ACC
get $A/workers/scripts scripts.json
get $A/workers/scripts/dspack-studio-composer/deployments deployments.json
get "$A/workers/scripts/dspack-studio-composer/versions?per_page=10" versions.json
get $A/workers/scripts/dspack-studio-composer/settings settings.json
get $A/workers/scripts/dspack-studio-composer/subdomain subdomain.json
get $A/workers/domains domains.json
get $A/workers/durable_objects/namespaces do-namespaces.json
get $A/ai-gateway/gateways gateways.json
get $A/ai-gateway/gateways/ds-ai-gateway gateway.json
get "$A/ai-gateway/gateways/ds-ai-gateway/logs?per_page=5&order_by=created_at&order_by_direction=desc" gateway-logs.json
get "$A/ai-gateway/gateways/default/logs?per_page=5&order_by=created_at&order_by_direction=desc" gateway-default-logs.json
get $A/ai-gateway/billing/credit-balance credit.json
get $A/ai-gateway/billing/spending-limit spending-limit.json
START=$(date -u -d 2026-12-01 +%s)000; END=$(date -u +%s)000
get "$A/ai-gateway/billing/usage-history?start_time=$START&end_time=$END&value_grouping_window=day" usage.json
get $A/access/apps access-apps.json
get $A/access/service_tokens access-service-tokens.json
get $A/workers/dispatch/namespaces dispatch.json
get $A/secrets_store/stores secrets-stores.json
get "/zones?per_page=50" zones.json
python3 -I - "$RAW" <<'PY'
import json, sys, os, subprocess
raw = sys.argv[1]
def J(n):
    try: return json.load(open(os.path.join(raw, n)))
    except Exception as e: return {"_error": str(e)}
print("checked (UTC):", subprocess.run(["date","-u","+%Y-%m-%dT%H:%M:%SZ"],capture_output=True,text=True).stdout.strip())
acc = J("accounts.json"); print("accounts visible:", len(acc.get("result") or []))
s = J("scripts.json"); print("## Workers on the account:", sorted(x["id"] for x in s.get("result", [])))
for x in s.get("result", []): print("  ", x["id"], "created", x.get("created_on"), "modified", x.get("modified_on"))
d = J("deployments.json")
print("## dspack-studio-composer: deployments (newest first)")
for x in (d.get("result") or {}).get("deployments", [])[:4]:
    print("  ", x["id"], x["created_on"], x.get("source"), [(v["version_id"], v["percentage"]) for v in x["versions"]])
v = J("versions.json"); r = v.get("result"); items = r["items"] if isinstance(r, dict) else (r or [])
print("## dspack-studio-composer: recent versions (uploads)")
for x in items[:10]: print("  ", x["id"], x["metadata"].get("created_on"), "number", x.get("number"), x["metadata"].get("source"), json.dumps(x.get("annotations", {}))[:160])
st = J("settings.json").get("result") or {}
print("## settings: bindings", sorted((b["name"], b["type"], b.get("text", "")) for b in st.get("bindings", [])))
print("## subdomain", J("subdomain.json").get("result"))
dm = J("domains.json"); print("## custom domains", [(x.get("hostname"), x.get("service")) for x in dm.get("result", [])])
do = J("do-namespaces.json"); print("## Durable Object namespaces:", [(x.get("name"), x.get("script"), x.get("class")) for x in (do.get("result") or [])], "success", do.get("success"), (do.get("errors") or "")[:1] if do.get("errors") else "")
dp = J("dispatch.json"); print("## dispatch namespaces:", dp.get("result") if dp.get("success") else ("not readable", str(dp.get("errors"))[:120]))
g = J("gateways.json"); print("## AI Gateway: gateways", [(x["id"], x.get("created_at"), x.get("modified_at")) for x in g.get("result", [])])
gw = J("gateway.json").get("result") or {}
print("## ds-ai-gateway:", {k: gw.get(k) for k in ("rate_limiting_limit","rate_limiting_interval","rate_limiting_technique","collect_logs","authentication","wholesale","modified_at")}, "spend_limits", json.dumps(gw.get("spend_limits"))[:300])
for n, lab in (("gateway-logs.json","ds-ai-gateway"),("gateway-default-logs.json","default")):
    lg = J(n); print(f"## {lab} logs: total", (lg.get("result_info") or {}).get("total_count"), "newest rows:", [(x.get("created_at"), x.get("model"), x.get("status_code"), x.get("cost")) for x in (lg.get("result") or [])[:3]])
print("## credit balance", {k: v for k, v in (J("credit.json").get("result") or {}).items() if k in ("balance","topup_config")})
print("## spending-limit", J("spending-limit.json").get("result"))
u = J("usage.json"); print("## usage-history since 2026-12-01 by day:", json.dumps(u.get("result"))[:600] if u.get("success") else ("error", str(u.get("errors"))[:200]))
ap = J("access-apps.json"); print("## Access apps:", [(x.get("name"), x.get("domain"), x.get("type"), x.get("updated_at")) for x in (ap.get("result") or [])])
print("## Access service tokens:", len(J("access-service-tokens.json").get("result") or []))
ss = J("secrets-stores.json"); print("## Secrets stores:", [(x.get("name"), x.get("created"), x.get("modified")) for x in (ss.get("result") or [])] if ss.get("success") else ("not readable", str(ss.get("errors"))[:120]))
z = J("zones.json"); print("## zones:", [(x["name"]) for x in (z.get("result") or [])] if z.get("success") else ("not readable", str(z.get("errors"))[:120]))
open(os.path.join(raw, "zone-ids.txt"), "w").write("\n".join(f'{x["id"]} {x["name"]}' for x in (z.get("result") or [])))
PY
