#!/usr/bin/env bash
# The Pilot A readiness corrections' closure: the three artifacts built in the repository directory from the merge's tree (the branch adds only docs/ to it), copied aside; the guards.
# Usage: build-merge.sh <directory that holds main-* and head-*>
set -u; MERGE=${2:?merge commit}
cd /home/user/dspack-studio; A=${1:?artifact directory}
echo "built from $(git rev-parse HEAD); paths outside docs/ that differ from the merge ${MERGE:0:8}: $(git diff --name-only $MERGE HEAD -- . ':!docs' | wc -l)"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
