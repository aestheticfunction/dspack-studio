#!/usr/bin/env bash
# Project Deletion Safety's closure: the three artifacts built in the repository directory from the merge's tree (the branch adds only docs/ to it), copied aside; the guards.
# main's default (b7c2a66) and the accepted code's three (8029ce9, nothing outside docs/ changed after it) were built the same way during the increment.
set -u
cd /home/user/dspack-studio; A=/tmp/claude-0/s/388941644046/scratchpad/art
echo "built from $(git rev-parse HEAD); paths outside docs/ that differ from the merge 2cbb171: $(git diff --name-only 2cbb1718e8a2eaead6282da9544ed6231d932cda HEAD -- . ':!docs' | wc -l)"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
