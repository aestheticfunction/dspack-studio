#!/usr/bin/env bash
# build-three.sh <label>: the three artifacts built in the repository directory at its present tree, copied aside; the guards
set -u
cd /home/user/dspack-studio; A=/tmp/claude-0/s/764485269694/scratchpad/art; L=$1
echo "built from $(git rev-parse HEAD) $(git status --porcelain | wc -l) uncommitted; paths outside docs/ that differ from main 2cbb171: $(git diff --name-only 2cbb1718e8a2eaead6282da9544ed6231d932cda HEAD -- . ':!docs' | tr '\n' ' ')"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; rm -rf $A/$L-default; cp -r apps/composer/out $A/$L-default
pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; rm -rf $A/$L-experimental; cp -r apps/composer/out-experimental $A/$L-experimental
pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; rm -rf $A/$L-local; cp -r apps/composer/out-local $A/$L-local
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
