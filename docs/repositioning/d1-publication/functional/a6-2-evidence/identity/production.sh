#!/bin/bash
# Read-only: the production Worker's current deployment (Cloudflare API; the token is injected by the session proxy).
ACC=$(curl -s https://api.cloudflare.com/client/v4/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
curl -s "https://api.cloudflare.com/client/v4/accounts/$ACC/workers/scripts/dspack-studio-composer/deployments" | python3 -c '
import json, sys, datetime
d = json.load(sys.stdin)["result"]["deployments"]
print("checked (UTC):", datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
print("script: dspack-studio-composer (read-only query of the deployments list; nothing changed)")
c = d[0]
print("current deployment:", c["id"], "created", c["created_on"])
for v in c["versions"]: print("  serves version", v["version_id"], "at", v["percentage"], "%")
print("expected: version 095857fd on deployment 02187a2f")
print("previous deployments:")
for x in d[1:4]: print("  ", x["id"], x["created_on"], [v["version_id"][:8] for v in x["versions"]])
'
