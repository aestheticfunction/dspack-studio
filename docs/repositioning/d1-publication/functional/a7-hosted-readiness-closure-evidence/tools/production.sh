#!/usr/bin/env bash
# A7 hosted readiness, closure: production read by GET only: deployment, hosted AI (--config-only: no POST), authority, every served file mirrored and compared with the merge's local default build. No browser is opened.
# Usage: production.sh <merge-default build> <mirror directory> <output directory> <suffix> <SHA-256 list of the files served before> <what that list is>
set -u; cd /home/user/dspack-studio; T=$(dirname "$(readlink -f "$0")"); B=$1; M=$2; O=$3; X=$4; BEFORE=$5; U=https://composer.aesthetic-function.com
red() { sed -E 's/\b[0-9a-f]{32}\b/<account>/g'; }; now() { date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"; }
rm -rf "$M"; mkdir -p "$M"
bash $T/cf.sh 2>&1 | red > $O/cf$X.txt & bash $T/authority.sh 2>&1 | red > $O/authority$X.txt &
bash $T/infrastructure.sh 2>&1 | red > $O/infrastructure$X.txt &
{ echo "$(now); --config-only: the verifier's one POST is not sent"; NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt CLOUDFLARE_API_TOKEN=placeholder-the-session-proxy-replaces-it node apps/composer/scripts/verify-hosted-ai-off.mjs --config-only 2>&1 | red; echo "GET /api/models: $(curl -s $U/api/models)"; } > $O/prod-hosted-ai$X.txt &
python3 -I $T/mirror.py $B $M $U > $O/prod-mirror-log$X.txt 2>&1; wait
(cd $M && find . -type f | LC_ALL=C sort | xargs sha256sum) > $O/prod-mirror-sha256$X.txt
{ now; echo "served before (${6:-the list given}): $(wc -l < $BEFORE) files; now: $(wc -l < $O/prod-mirror-sha256$X.txt)"
  python3 -I - $BEFORE $O/prod-mirror-sha256$X.txt <<'PY'
import sys
r=lambda p:{l.split(None,1)[1].strip():l.split()[0] for l in open(p) if l.strip()}
a,b=r(sys.argv[1]),r(sys.argv[2]); print('byte-identical under the same name:',sum(a.get(k)==v for k,v in b.items()))
for k in sorted(set(a)|set(b)):
    if a.get(k)!=b.get(k): print('  ',k,'only before' if k not in b else 'only now' if k not in a else 'changed')
PY
} > $O/mirror-vs-before$X.txt
{ now; echo "# words only the experimental and local-only builds hold"; for w in "Put back" "cf-rc" "data-receipt" "connected-confirm" "hosted-access" "Your sign-in has expired" "Your session is open until" "composer-pilot" "PILOT_LEDGER" "is not collected or sent"; do echo "\"$w\": in $(grep -rlF -- "$w" $M | wc -l) served file(s)"; done; } > $O/not-served$X.txt
D=$(mktemp -d); mkdir -p $D/scripts; cp apps/composer/scripts/check-default-artifact.mjs $D/scripts/; cp -r apps/composer/experimental $D/; cp -r $M $D/out; { echo "# the repository's check-default-artifact.mjs, unmodified, copied to a scratch tree whose out/ is production's served files"; (cd $D && node scripts/check-default-artifact.mjs 2>&1); echo "exit $?"; } > $O/prod-check-default$X.txt; rm -rf $D
