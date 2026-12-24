#!/usr/bin/env bash
# The whole spec against each control's artifact. CI=1 so that Playwright refuses a port already in use: a server left by a stopped run would answer for another artifact. Usage: controls-run.sh <out dir> <port> <workers> <names...>
set -u
cd /home/user/dspack-studio; O=$1; P=$2; W=$3; shift 3
for n in "$@"; do
  COMPOSER_OUT_DIR=nc-$n COMPOSER_SMOKE_PORT=$P CI=1 npx playwright test --config playwright.composer-smoke.config.ts composer-project-deletion --workers=$W --retries=0 --trace off --reporter=list --output /tmp/claude-0/s/388941644046/scratchpad/tr-$P > $O/$n.txt 2>&1
  echo "$n: $(grep -E '^  [0-9]+ (passed|failed)' $O/$n.txt | tr -s ' \n' ' ')"
done
