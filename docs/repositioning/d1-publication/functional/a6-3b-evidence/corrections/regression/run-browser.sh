#!/usr/bin/env bash
# A6.3b corrections regression: the browser suites at the corrections head (58888a5), against the artifacts that
# build-corrections.sh left in place (default, experimental, local-only), one after another.
set -u
cd /home/user/dspack-studio
R=/tmp/claude-0/s/011906504873/scratchpad/corr/regression
PW=/tmp/claude-0/s/011906504873/scratchpad/pw
HEADSHA=$(git rev-parse --short HEAD)
stamp () { echo "# $1 at $HEADSHA; started $(date -u +%Y-%m-%dT%H:%M:%SZ)"; }
{ stamp "the experimental configuration (both projects) through exp.config.ts"; PLAYWRIGHT_JSON_OUTPUT_NAME=$R/browser-experimental-full.json npx playwright test --config $PW/exp.config.ts --reporter=line,json; echo "exit $?"; echo "# finished $(date -u +%Y-%m-%dT%H:%M:%SZ)"; } > $R/browser-experimental-full.txt 2>&1
for cfg in playwright.composer-smoke.config.ts playwright.composer-agent.config.ts playwright.composer-local.config.ts playwright.composer-agent-experimental.config.ts; do
  n=$(echo $cfg | sed 's/playwright\.composer-//; s/\.config\.ts//')
  { stamp "$cfg through wrap.config.ts"; CFG=$cfg npx playwright test --config $PW/wrap.config.ts --reporter=list; echo "exit $?"; echo "# finished $(date -u +%Y-%m-%dT%H:%M:%SZ)"; } > $R/browser-$n.txt 2>&1
done
echo done > $R/browser-done
