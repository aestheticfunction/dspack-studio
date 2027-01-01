#!/usr/bin/env bash
# GET only. What the merge must leave alone, in one file made to be compared: every Worker's live version and settings (values only as short digests), hostnames, zone routes, gateways, their calls and policies, Access, credit. No account id, address, team or secret is written. Usage: state.sh <file>
A=https://api.cloudflare.com/client/v4; ACC=$(curl -s $A/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])'); Z=$(curl -s "$A/zones?name=aesthetic-function.com" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
python3 -I - "$ACC" "$Z" > "$1" <<'P'
import sys,json,hashlib,subprocess
from concurrent.futures import ThreadPoolExecutor
acc,zone=sys.argv[1:]; A="https://api.cloudflare.com/client/v4"
def get(p):
    d=json.loads(subprocess.run(["curl","-s","--retry","2",A+(p if p.startswith("/zones") else f"/accounts/{acc}"+p)],capture_output=True,text=True).stdout)
    return d if d.get("success") else {"result":None,"error":d.get("errors")}
h=lambda v: hashlib.sha256(json.dumps(v,sort_keys=True).encode()).hexdigest()[:12]
ws=sorted(w["id"] for w in get("/workers/scripts")["result"]); out=[]
def worker(w):
    dep=get(f"/workers/scripts/{w}/deployments")["result"]["deployments"][0]; st=get(f"/workers/scripts/{w}/settings")["result"] or {}; sub=get(f"/workers/services/{w}/environments/production/subdomain")["result"]
    plain={b["name"]:b.get("text") for b in st.get("bindings",[]) if b["name"] in("HOSTED_AI","HOSTED_AI_UNTIL","HOSTED_MODEL","HOSTED_GATEWAY")}
    return [f"worker {w}: live {[(v['version_id'],v['percentage']) for v in dep['versions']]} since {dep['created_on']} ({dep.get('source')})",f"worker {w}: settings {sorted((b['name'],b['type']) for b in st.get('bindings',[]))} {plain}",f"worker {w}: digest of all settings {h({k:v for k,v in st.items() if k not in ('modified_on',)})}; other addresses {sub}"]
with ThreadPoolExecutor(4) as ex: rows=list(ex.map(worker,ws))
for r in rows: out+=r
doms=get("/workers/domains")["result"]; out+=[f"hostname {d['hostname']} -> {d['service']} previews {d['previews_enabled']} enabled {d['enabled']} record {h(d['id'])}" for d in sorted(doms,key=lambda d:d["hostname"])]
out.append(f"routes of the zone: {get(f'/zones/{zone}/workers/routes').get('result')}")
for g in sorted(get("/ai-gateway/gateways")["result"],key=lambda g:g["id"]):
    logs=get(f"/ai-gateway/gateways/{g['id']}/logs?per_page=1&order_by=created_at&order_by_direction=desc"); r=logs["result"] or []
    out.append(f"gateway {g['id']}: digest {h({k:v for k,v in g.items() if k!='modified_at'})} modified {g['modified_at']} billing {g.get('workers_ai_billing_mode')} byok_only {g.get('byok_only')} wholesale {g.get('wholesale')} zdr {g.get('zdr')} collect_logs {g.get('collect_logs')}; rows {(logs.get('result_info') or {}).get('total_count')} newest {r[0]['created_at'] if r else None}")
out.append(f"pilot gateway policies digest {h(get('/ai-gateway/gateways/composer-pilot-a/policies').get('result'))}")
for a in sorted(get("/access/apps")["result"],key=lambda a:a["name"]): out.append(f"access {a['name']}: digest {h({k:v for k,v in a.items() if k!='updated_at'})} updated {a.get('updated_at')} session {a.get('session_duration')} policies {len(a.get('policies') or [])}")
out.append(f"credit cents {get('/ai-gateway/billing/credit-balance')['result']['balance']}")
out.append(f"durable objects {sorted((n['name'],h(n['id'])) for n in get('/workers/durable_objects/namespaces')['result'])}")
print("\n".join(out))
P
for h in pilot composer studio www; do echo "GET https://$h.aesthetic-function.com/ signed out: $(curl -s -o /dev/null -w '%{http_code}' https://$h.aesthetic-function.com/)"; done >> "$1"
echo "GET https://aesthetic-function.com/: $(curl -s -o /dev/null -w '%{http_code}' https://aesthetic-function.com/)" >> "$1"
echo "GET https://composer.aesthetic-function.com/api/models: $(curl -s https://composer.aesthetic-function.com/api/models)" >> "$1"
