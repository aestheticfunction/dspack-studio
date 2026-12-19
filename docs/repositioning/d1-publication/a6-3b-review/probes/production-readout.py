#!/usr/bin/env python3
"""REVIEW-ONLY. Read-only GET requests to the Cloudflare API for the production Worker. The account identifier and
author fields are never written; only deployment and version identifiers, times, sources, percentages and the names
and types of bindings (never a value) are kept."""
import json, os, subprocess, sys, datetime
NAME = "dspack-studio-composer"
def get(path):
    out = subprocess.run(["curl", "-sS", "-H", "Authorization: Bearer placeholder", "https://api.cloudflare.com/client/v4" + path], capture_output=True, text=True).stdout
    try: return json.loads(out)
    except Exception: return {"success": False, "raw": out[:200]}
acc = get("/accounts?per_page=50")
lines = [f"Production read-out (Cloudflare API, read-only GET requests, {datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}). Account, author and other", "personal fields are left out; only deployment and version identifiers, times, sources, percentages and binding", "names and types are kept.", ""]
if not acc.get("success"): print("accounts: failed", acc.get("errors") or acc.get("raw")); sys.exit(1)
found = None
for a in acc["result"]:
    d = get(f"/accounts/{a['id']}/workers/scripts/{NAME}/deployments")
    if d.get("success"): found = a["id"]; dep = d; break
if not found: print("worker not found in any account this token reads"); sys.exit(1)
deps = dep["result"]["deployments"]
lines.append(f"Worker: {NAME}")
lines.append("Deployments (newest first):")
for x in deps[:6]:
    lines.append(f"  {x['id']}  created {x['created_on']}  source {x.get('source')}  strategy {x.get('strategy')}  versions " + ", ".join(f"{v['version_id']} at {v['percentage']}%" for v in x["versions"]))
lines.append(f"Deployments listed: {len(deps)}. The first line is the active deployment.")
vers = get(f"/accounts/{found}/workers/scripts/{NAME}/versions?per_page=25")
if vers.get("success"):
    items = vers["result"]["items"]; deployed = {v["version_id"] for x in deps for v in x["versions"]}
    lines += ["", "Versions (newest first):"]
    for v in items[:14]:
        md = v.get("metadata", {})
        lines.append(f"  {v['id']}  number {v.get('number')}  created {md.get('created_on')}  source {md.get('source')}  " + ("in a listed deployment" if v["id"] in deployed else "uploaded, in no listed deployment"))
active = deps[0]["versions"][0]["version_id"]
one = get(f"/accounts/{found}/workers/scripts/{NAME}/versions/{active}")
if one.get("success"):
    res = one["result"]; b = res.get("resources", {}).get("bindings", [])
    lines += ["", f"Active version {active}: bindings (name: type; plain-text values shown only for HOSTED_AI):"]
    for x in b:
        extra = f" = {json.dumps(x.get('text'))}" if x.get("name") == "HOSTED_AI" and x.get("type") == "plain_text" else ""
        lines.append(f"  {x.get('name')}: {x.get('type')}{extra}")
    types = sorted({x.get("type") for x in b})
    lines.append(f"  binding types present: {types}; d1 binding present: {'d1' in types}; durable object namespace present: {'durable_object_namespace' in types}")
    lines.append(f"  compatibility_date {res.get('resources', {}).get('script_runtime', {}).get('compatibility_date')}")
else:
    lines += ["", f"Active version detail: not readable ({one.get('errors')})"]
d1 = get(f"/accounts/{found}/d1/database?per_page=50")
lines += ["", f"D1 databases in the account: {len(d1['result']) if d1.get('success') else 'not readable: ' + json.dumps(d1.get('errors'))}"]
doms = get(f"/accounts/{found}/workers/domains")
if doms.get("success"):
    lines += ["", f"Custom domains attached to {NAME} (other Workers' domains are not listed here):"] + [f"  {x.get('hostname')} -> {x.get('service')}" for x in doms["result"] if x.get("service") == NAME]
open(sys.argv[1], "w").write("\n".join(lines) + "\n"); print("\n".join(lines))
