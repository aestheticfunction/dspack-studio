#!/usr/bin/env bash
# GET only: the pilot's live version and settings. Compares the three Access settings with Cloudflare's own records and prints no value.
G=./cfget.sh; W=dspack-studio-composer-pilot
date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"
$G workers/scripts/$W/deployments | python3 -c 'import json,sys; [print("deployment",d["created_on"][:19],[(v["version_id"],v["percentage"]) for v in d["versions"]]) for d in json.load(sys.stdin)["result"]["deployments"]]'
V=${1:-$($G workers/scripts/$W/deployments | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["deployments"][0]["versions"][0]["version_id"])')}
export ORG="$($G access/organizations)" APPS="$($G access/apps)"
$G workers/workers/$W/versions/$V | python3 -c '
import json,sys,os
r=json.load(sys.stdin)["result"]; b={x["name"]:x for x in r["bindings"]}
org="https://"+json.loads(os.environ["ORG"])["result"]["auth_domain"]; apps={a["name"]:a["aud"] for a in json.loads(os.environ["APPS"])["result"]}
print("bindings",sorted((k,v["type"]) for k,v in b.items()))
for k in ("HOSTED_AI","HOSTED_AI_UNTIL","HOSTED_MODEL","HOSTED_GATEWAY"): print(k,repr(b[k].get("text")))
i=b.get("ACCESS_ISSUER"); print("ACCESS_ISSUER","absent" if not i else (i["type"],"is this team, exactly" if i.get("text")==org else "DOES NOT MATCH"))
a=b.get("ACCESS_AUD"); print("ACCESS_AUD","absent" if not a else (a["type"],"is AF Composer Pilot A, exactly" if a.get("text")==apps["AF Composer Pilot A"] else "IS THE PUBLIC APPLICATION" if a.get("text")==apps["AF Composer"] else "DOES NOT MATCH"))
o=b.get("PILOT_OPERATOR"); print("PILOT_OPERATOR","absent" if not o else (o["type"],"value hidden" if "text" not in o else "VALUE IS READABLE"))
print("others",sorted(set(b)-{"AI","ASSETS","LEDGER","CF_VERSION_METADATA","HOSTED_AI","HOSTED_AI_UNTIL","HOSTED_MODEL","HOSTED_GATEWAY","ACCESS_ISSUER","ACCESS_AUD","PILOT_OPERATOR"}))'
$G workers/scripts/$W/script-settings | python3 -c 'import json,sys; print("logs",json.load(sys.stdin)["result"].get("observability"))'
echo "subdomain $($G workers/scripts/$W/subdomain | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"])')"
for p in / /api/models; do curl -s -o /dev/null -w "signed out $p %{http_code}\n" https://pilot.aesthetic-function.com$p; done
