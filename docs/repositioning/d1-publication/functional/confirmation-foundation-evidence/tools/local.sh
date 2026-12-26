#!/usr/bin/env bash
# local.sh <tag> <spec> <grep> [grep-invert]: a spec of the experimental suite on the LOCAL-ONLY artifact (apps/composer/out-local), served by the repository's own local demonstration runner
S=/tmp/claude-0/s/651311929823/scratchpad; cd /home/user/dspack-studio
SCRATCH=$S CFG=playwright.composer-local.config.ts ONLY=none EXTRA=$2 WORKERS=1 TAG=$1 npx playwright test -c $S/tools/wrapper.config.ts -g "$3" ${4:+--grep-invert "$4"} 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' > $S/logs/$1.txt
grep -E '^ +[0-9]+ (passed|failed)' $S/logs/$1.txt; grep -E "✘" $S/logs/$1.txt | cut -c1-200
