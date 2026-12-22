#!/usr/bin/env bash
# Interaction-readiness second corrections review: build the default, experimental and local-only artifacts at the revised
# head in the same worktree directory the original review built 143e516's and main's in (so paths inside the bundles
# agree), each output copied aside to <artifact dir>/head-*. The three artifacts are left in place in the worktree.
# (The original review's build-artifacts.sh, for one commit.)
# Usage: build-head.sh <worktree> <artifact dir> <head sha>
set -u
WT=$1; A=$2; HEAD_SHA=$3
cd "$WT"
git checkout -q --detach "$HEAD_SHA" || exit 1
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
mkdir -p "$A"; rm -rf "$A"/head-*
echo "== head at $(git rev-parse HEAD); pnpm-lock.yaml against a520dda: $(git diff --quiet a520dda HEAD -- pnpm-lock.yaml package.json apps/composer/package.json && echo same || echo DIFFERENT)"
echo "-- default"; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled" ; cp -r apps/composer/out "$A/head-default"
echo "-- experimental"; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental "$A/head-experimental"
echo "-- local-only"; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local "$A/head-local"
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4; echo "exit $?"
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
echo "-- check-default-artifact (again, alone)"; (cd apps/composer && node scripts/check-default-artifact.mjs 2>&1 | tail -2)
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l)"
