#!/bin/bash
# rr-prod.sh <out file> <note>: production read by GET only: the worker's deployments and uploads, its public files against the list recorded
# before the candidate's push, the two API paths, and the pull request's state.
S=/tmp/claude-0/s/833622211653/scratchpad; out=$1; note=$2
CF=https://api.cloudflare.com/client/v4; H="Authorization: Bearer dummy"
acct=$(curl -s -H "$H" "$CF/accounts" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
W="$CF/accounts/$acct/workers/scripts/dspack-studio-composer"
{
echo "checked (UTC): $(date -u +%FT%TZ); GET only; $note"
echo "## Deployments (newest first)"
curl -s -H "$H" "$W/deployments" | python3 -c 'import json,sys
for d in json.load(sys.stdin)["result"]["deployments"][:3]: print(d["id"], d["created_on"], d.get("source"), [(v["version_id"], v["percentage"]) for v in d["versions"]])'
echo "## Recent versions (uploads), newest first"
curl -s -H "$H" "$W/versions" | python3 -c 'import json,sys
for v in json.load(sys.stdin)["result"]["items"][:10]: print(v["id"][:8], v["metadata"].get("created_on"), json.dumps(v.get("annotations",{})))'
echo "## Public files against the recorded list"
ref=$S/extract/cand/docs/repositioning/d1-publication/functional/confirmation-correction-evidence/production/prod-mirror-sha256-before-push.txt
n=0; same=0
while read -r sum path; do
  p=${path#./}; p=${p#\*}; url="https://composer.aesthetic-function.com/${p}"; [ "$p" = index.html ] && url="https://composer.aesthetic-function.com/"; [ "$p" = 404.html ] && url="https://composer.aesthetic-function.com/404"
  got=$(curl -s -H "Accept: text/html" "$url" | sha256sum | cut -d' ' -f1); n=$((n+1))
  if [ "$got" = "$sum" ]; then same=$((same+1)); else echo "DIFFERS $p"; fi
done < "$ref"
echo "$same of $n as recorded"
echo "## API paths"
for p in /api/authority /api/models; do echo "$p $(curl -s -o /tmp/claude-0/s/833622211653/scratchpad/rr/production/body.tmp -w '%{http_code}' https://composer.aesthetic-function.com$p) $(head -c 80 $S/rr/production/body.tmp)"; done; rm -f $S/rr/production/body.tmp
echo "## Pull request 203, main, runs, open pull requests"
gh api repos/aestheticfunction/dspack-studio/pulls/203 --jq '"state=\(.state) draft=\(.draft) merged=\(.merged) head=\(.head.sha) base=\(.base.sha) commits=\(.commits) updated=\(.updated_at)"'
gh api repos/aestheticfunction/dspack-studio/branches/main --jq '"main=\(.commit.sha)"'
gh api "repos/aestheticfunction/dspack-studio/actions/runs?branch=claude/beautiful-cray-yd4ikn&per_page=20" --jq '.workflow_runs[] | "run \(.id) attempt \(.run_attempt) \(.conclusion) \(.head_sha[0:8]) \(.event)"'
gh api "repos/aestheticfunction/dspack-studio/pulls?state=open&per_page=50" --jq '.[] | "open pull request \(.number) \(.head.ref) draft=\(.draft)"'
} > "$out" 2>&1
