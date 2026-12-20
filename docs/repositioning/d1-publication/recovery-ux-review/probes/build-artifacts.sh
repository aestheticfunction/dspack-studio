#!/usr/bin/env bash
# Recovery UX review: build the default, experimental and local-only artifacts at the reviewed head and at the base
# (main 0f6dd7b), in ONE worktree directory (so paths inside the bundles agree), each output copied aside to $A.
# Usage: build-artifacts.sh <worktree> <artifact dir> <head sha> <base sha>
set -u
WT=$1; A=$2; HEAD_SHA=$3; BASE_SHA=$4
cd "$WT"
build () { # label
  local label=$1
  rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
  echo "== $label at $(git rev-parse HEAD) =="
  echo "-- $label default"; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled" ; cp -r apps/composer/out "$A/$label-default"
  echo "-- $label experimental"; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental "$A/$label-experimental"
  echo "-- $label local-only"; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local "$A/$label-local"
  echo "-- $label check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4; echo "exit $?"
  echo "-- $label check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
  echo "-- $label check-default-artifact (again, alone)"; (cd apps/composer && node scripts/check-default-artifact.mjs 2>&1 | tail -2)
}
mkdir -p "$A"; rm -rf "$A"/head-* "$A"/base-*
git checkout -q --detach "$BASE_SHA" && build base
git checkout -q --detach "$HEAD_SHA" && build head
echo "back at $(git rev-parse HEAD)"; git status --short | head
