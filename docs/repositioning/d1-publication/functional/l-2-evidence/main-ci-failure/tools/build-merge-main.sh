#!/usr/bin/env bash
# L-2 closure (adapted from A6.3b's): build the default artifact at the merge (0f6dd7b) and at main before it (c899d6f), in the repository
# directory so bundle paths agree, copying each aside; plus the experimental and local-only artifacts at the merge and
# the isolation check. Checks out each commit detached and returns to the branch; the working tree is clean throughout.
set -u
cd /home/user/dspack-studio
A=/tmp/claude-0/s/688853027030/scratchpad/close/art; mkdir -p $A
rm -rf $A/*
clean () { rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next; }
git checkout -q 0f6dd7b542152a3f66abd2ddc5f03e9cacd93967; clean
echo "== merge default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
echo "== merge experimental =="; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
echo "== merge local-only =="; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
echo "== merge check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
git checkout -q c899d6f01413b13849b7f3bf026018955d73060c; clean
echo "== main default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/main-default
git checkout -q claude/dazzling-sagan-jlnn5t; clean
echo "back at $(git rev-parse HEAD)"; git status --short | head -3
echo done
