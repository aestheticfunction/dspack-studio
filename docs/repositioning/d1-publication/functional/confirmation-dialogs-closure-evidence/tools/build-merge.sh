#!/usr/bin/env bash
# CSA-2's closure: the three artifacts built in the repository directory from the merge's tree (the branch adds only docs/ to it), copied aside; the guards.
# Usage: build-merge.sh <directory that holds main-* and head-*>
set -u
cd /home/user/dspack-studio; A=${1:?artifact directory}
echo "built from $(git rev-parse HEAD); paths outside docs/ that differ from the merge efa45d91: $(git diff --name-only efa45d91c8317f1caf9c13e8b0f6db7d4d33ed7e HEAD -- . ':!docs' | wc -l)"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
