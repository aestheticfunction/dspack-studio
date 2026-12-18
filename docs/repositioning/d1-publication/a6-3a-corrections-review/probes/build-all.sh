#!/bin/bash
# Builds, in ONE directory (so webpack module ids are comparable): default at head, default at main, then
# experimental and local-only at head (left in place for the browser runs).
set -u
cd /tmp/claude-0/s/592674766503/scratchpad/pr
A=/tmp/claude-0/s/592674766503/scratchpad/out/artifacts
L=$A/build.log; : > $L
step() { echo "### $1" | tee -a $L; shift; "$@" >> $L 2>&1; echo "exit=$? ($(date -u +%H:%M:%SZ))" | tee -a $L; }
step "typecheck at head" pnpm -r typecheck
step "contracts" pnpm build:contracts
git checkout -q --detach 217464f
step "default build at head" pnpm --filter composer build
rm -rf $A/head-default && cp -r apps/composer/out $A/head-default
git checkout -q --detach fbe5a5e
step "default build at main" pnpm --filter composer build
rm -rf $A/main-default && cp -r apps/composer/out $A/main-default
step "experimental build at main" pnpm --filter composer build:experimental
rm -rf $A/main-experimental && cp -r apps/composer/out-experimental $A/main-experimental
git checkout -q --detach 217464f
step "default build at head again (left in place)" pnpm --filter composer build
step "experimental build at head" pnpm --filter composer build:experimental
rm -rf $A/head-experimental && cp -r apps/composer/out-experimental $A/head-experimental
step "local-only build at head" pnpm --filter composer build:local
rm -rf $A/head-local && cp -r apps/composer/out-local $A/head-local
step "check-experimental-deploy --local-artifact" node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact
git status --short | head -5 >> $L
echo "ALL DONE" | tee -a $L
