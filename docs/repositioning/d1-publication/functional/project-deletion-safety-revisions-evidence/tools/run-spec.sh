#!/usr/bin/env bash
# run.sh <artifact dir under serve> <port> <tag> <workers> [playwright args]: the deletion spec against one built artifact
S=/tmp/claude-0/s/388941644046/scratchpad; export PLAYWRIGHT_BROWSERS_PATH=$S/pw; cd /home/user/dspack-studio
A=$1 P=$2 T=$3 W=$4; shift 4
ln -sfn $S/art/$A $S/serve/apps/composer/$A 2>/dev/null
SCRATCH=$S CFG=playwright.composer-smoke.config.ts PROJECT=composer-product ONLY=${ONLY-composer-project-deletion.spec.ts} WORKERS=$W TAG=$T WPORT=$P ART=$A \
  timeout ${LIMIT:-115} pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list --retries=0 "$@" > $S/tr/ev/$T.txt 2>&1
sed 's/\x1b\[[0-9;]*m//g' $S/tr/ev/$T.txt | grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)" | tr '\n' ' '; echo "<- $T"
