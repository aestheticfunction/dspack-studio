#!/bin/bash
# snapshot.sh <dir>: everything the merge must leave alone, read only.
S=/tmp/claude-0/s/059211114215/scratchpad; C=$S/closure; O=$C/$1
cd /home/user/dspack-studio
export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 CLOUDFLARE_API_TOKEN=placeholder
export CLOUDFLARE_ACCOUNT_ID=$(curl -s https://api.cloudflare.com/client/v4/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
bash $C/tools/state.sh $O/state.txt &
bash $C/tools/cf.sh > $O/public-deployments.txt &
node apps/composer/scripts/verify-hosted-ai-off.mjs > $O/hosted-ai-off.txt 2>&1 &
( for a in --off --hostname=after --access=after; do node apps/composer/scripts/check-pilot-deploy.mjs $a; echo "exit $?"; done > $O/pilot-off.txt 2>&1 ) &
( echo "checked (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"; python3 -I $C/tools/mirror.py $S/int/cand-out/out $C/served-$1 https://composer.aesthetic-function.com ) > $O/mirror-log.txt 2>&1 &
wait
(cd $C/served-$1 && find . -type f | sort | xargs sha256sum) > $O/served.sha256
sed -i "s/$CLOUDFLARE_ACCOUNT_ID/<account>/g" $O/*.txt
