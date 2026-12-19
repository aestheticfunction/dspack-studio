#!/usr/bin/env bash
# A6.3a closure: build the default artifact at the merge (e2ecfde) and at main before it (fbe5a5e), in the repository
# directory so bundle paths agree, copying each aside; plus the experimental and local-only artifacts at the merge and
# the isolation check. Checks out each commit detached and returns to the branch; the working tree is clean throughout.
set -u
cd /home/user/dspack-studio
A=/tmp/claude-0/s/168696164418/scratchpad/close/art
rm -rf $A/*
clean () { rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next; }
git checkout -q e2ecfde444dac1baed658836c1b78b8d59c0d600; clean
echo "== merge default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
echo "== merge experimental =="; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
echo "== merge local-only =="; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
echo "== merge check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
git checkout -q fbe5a5ec873183c512ba8c423c8b03e8059b4cda; clean
echo "== main default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/main-default
git checkout -q claude/loving-albattani-nqim54; clean
echo "back at $(git rev-parse HEAD)"; git status --short | head -3
echo done
