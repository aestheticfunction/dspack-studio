#!/usr/bin/env bash
# CSA-1: production read by GET only: deployment, hosted AI (--config-only: no POST), authority, every served file mirrored
# and compared with the closure's last list and with a local default build. No browser is opened.
# Usage: production.sh <local default build> <mirror directory> <output directory> <suffix>
set -u; T=$(dirname "$(readlink -f "$0")"); R=$(cd "$T/../../../../../.." && pwd); cd "$R"; B=$1; M=$2; O=$3; X=$4; U=https://composer.aesthetic-function.com
BEFORE=$R/docs/repositioning/d1-publication/functional/journey-deletion-safety-closure-evidence/production/prod-mirror-sha256-final.txt
red() { sed -E 's/\b[0-9a-f]{32}\b/<account>/g'; }; now() { date -u +"checked (UTC): %Y-%m-%dT%H:%M:%SZ"; }
rm -rf "$M"; mkdir -p "$M"
bash $T/cf.sh 2>&1 | red > $O/cf$X.txt & bash $T/authority.sh 2>&1 | red > $O/authority$X.txt &
{ echo "$(now); --config-only: the verifier's one POST is not sent"; NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt CLOUDFLARE_API_TOKEN=placeholder-the-session-proxy-replaces-it node apps/composer/scripts/verify-hosted-ai-off.mjs --config-only 2>&1 | red; echo "GET /api/models: $(curl -s $U/api/models)"; } > $O/prod-hosted-ai$X.txt &
python3 -I $T/mirror.py $B $M $U > $O/prod-mirror-log$X.txt 2>&1; wait
(cd $M && find . -type f | LC_ALL=C sort | xargs sha256sum) > $O/prod-mirror-sha256$X.txt
{ now; echo "served at PJS-1's closure (deployment c4537a62): $(wc -l < $BEFORE) files; now: $(wc -l < $O/prod-mirror-sha256$X.txt)"
  python3 -I - $BEFORE $O/prod-mirror-sha256$X.txt <<'PY'
import sys
r=lambda p:{l.split(None,1)[1].strip():l.split()[0] for l in open(p) if l.strip()}
a,b=r(sys.argv[1]),r(sys.argv[2]); print('byte-identical under the same name:',sum(a.get(k)==v for k,v in b.items()))
for k in sorted(set(a)|set(b)):
    if a.get(k)!=b.get(k): print('  ',k,'only before' if k not in b else 'only now' if k not in a else 'changed')
PY
} > $O/mirror-vs-closure$X.txt
