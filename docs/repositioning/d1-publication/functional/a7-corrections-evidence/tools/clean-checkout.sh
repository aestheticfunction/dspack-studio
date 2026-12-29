#!/bin/bash
# A clean checkout of what will be committed, installed from the lockfile, then every step of CI's main job in CI's order (the experimental page tests: the new and the restore files only).
S=/tmp/claude-0/s/476556512240/scratchpad; R=$S/fresh; rm -rf $R; mkdir -p $R; L=$S/fresh-steps; mkdir -p $L; : > $L/steps.txt
cd /home/user/dspack-studio; git ls-files -co --exclude-standard -z | xargs -0 cp --parents -P -t $R 2>>$L/copy.txt; cd $R; git init -q; git add -A >/dev/null 2>&1
tree() { (cd $1 && git ls-files -co --exclude-standard -- apps packages e2e contracts scripts '*.json' '*.jsonc' '*.yaml' '*.ts' .github | LC_ALL=C sort -u | xargs -d '\n' sha256sum | sha256sum | cut -c1-16); }
echo "code: working tree $(tree /home/user/dspack-studio), clean checkout $(tree $R); built files in it: $(ls -d $R/packages/*/dist $R/apps/*/out* $R/apps/composer/app/demo 2>/dev/null | wc -l)" >> $L/steps.txt
export CI=1 NO_COLOR=1 PLAYWRIGHT_BROWSERS_PATH=$S/pw
step() { local n=$1; shift; local t=$SECONDS; "$@" > $L/$n.txt 2>&1; echo "$(date -u +%H:%M:%SZ) $n exit $? ($((SECONDS-t)) s)" >> $L/steps.txt; }
pw() { local n=$1; shift; step $n pnpm exec playwright test --trace off --reporter list "$@"; }
step install pnpm install --frozen-lockfile --offline
step contracts-build pnpm --filter @dspack-studio/contracts build:catalogs
step contracts-sync pnpm --filter @dspack-studio/contracts check:sync
step contracts-drift pnpm --filter @dspack-studio/contracts drift-check
step unit pnpm test
step typecheck pnpm -r typecheck
step build-web pnpm --filter web build
step s3-interop env AGENT_CHROMIUM=/opt/pw-browsers/chromium_headless_shell S3_INTEROP=1 pnpm --filter authority test test/s3-interop.test.ts
pw pw-main
step build-default pnpm --filter composer build
pw pw-smoke --config playwright.composer-smoke.config.ts
pw pw-agent --config playwright.composer-agent.config.ts
step build-experimental pnpm --filter composer build:experimental
pw pw-experimental-part --config playwright.composer-experimental.config.ts composer-a6-3b composer-a7-hosted usefulness-sheet
step build-local pnpm --filter composer build:local
step isolation-local node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
pw pw-local --config playwright.composer-local.config.ts
pw pw-agent-experimental --config playwright.composer-agent-experimental.config.ts
step check-experimental node apps/composer/scripts/check-experimental-deploy.mjs
step check-pilot node apps/composer/scripts/check-pilot-deploy.mjs
echo "done $(date -u +%H:%M:%SZ), code $(tree $R)" >> $L/steps.txt
