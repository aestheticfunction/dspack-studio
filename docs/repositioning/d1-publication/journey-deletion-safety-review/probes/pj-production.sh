#!/usr/bin/env bash
# Review: production read, GET requests only. Nothing is pressed there and nothing is sent but these reads.
#   1. the deployments and recent versions of the Worker that serves the Composer (Cloudflare's API; the account id is an
#      argument and is not written to the output)
#   2. the chunk that holds Preview in main's default artifact, fetched from the production host and compared byte for byte
# Usage: pj-production.sh <cloudflare account id> <main's default artifact dir> <out file>
set -u
A=$1; ART=$2; OUT=$3; T=$(mktemp -d)
api() { curl -sS "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/dspack-studio-composer/$1" -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN:-set-by-the-session}"; }
{
  date -u +"read (UTC): %Y-%m-%dT%H:%M:%SZ"
  api deployments > "$T/d.json"; api "versions?per_page=15" > "$T/v.json"
  python3 - "$T/d.json" "$T/v.json" <<'PY'
import json, sys
d, v = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
print("## Deployments of dspack-studio-composer (newest first)")
for x in d["result"]["deployments"][:5]: print(x["id"], x["created_on"], x.get("source"), [(y["version_id"], y["percentage"]) for y in x["versions"]])
print("## Recent versions (uploads), newest first")
for x in v["result"]["items"][:15]: print(x["id"][:8], x["metadata"].get("created_on"), json.dumps(x.get("annotations", {}), sort_keys=True))
PY
  for f in $(cd "$ART" && grep -rl 'flow-delete-' --include=*.js .); do
    code=$(curl -sS -o "$T/served" -w "%{http_code}" "https://composer.aesthetic-function.com/${f#./}")
    echo "GET /${f#./} -> $code; served sha256 $(sha256sum < "$T/served" | cut -c1-64); main's build sha256 $(sha256sum < "$ART/$f" | cut -c1-64)"
    echo "served file: occurrences of the candidate's marker flow-delete-confirm-: $(grep -c 'flow-delete-confirm-' "$T/served")"
  done
  curl -sS -o /dev/null -w "GET / -> %{http_code}\n" https://composer.aesthetic-function.com/
  curl -sS https://composer.aesthetic-function.com/api/models -w " <- GET /api/models %{http_code}\n"
} > "$OUT"
rm -rf "$T"
