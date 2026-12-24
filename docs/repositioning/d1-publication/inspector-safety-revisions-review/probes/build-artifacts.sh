#!/usr/bin/env bash
# Inspector Safety revisions review: build the three artifacts at the revised head in the worktree directory in which the
# first review built main's and the reviewed head's (so paths inside the bundles agree), each copied aside to
# <artifact dir>/rev-<kind>. Usage: build-artifacts.sh <build worktree> <artifact dir>
set -u
WT=$1; A=$2
cd "$WT"; mkdir -p "$A"
git checkout -q --detach 2ad50c5b02abbf808ce644b6177c887cfb2e3c7e || exit 1
echo "== rev at $(git rev-parse HEAD); $(date -u +%H:%M:%S) UTC; lockfile against the reviewed head: $(git diff --quiet 8124f74 HEAD -- pnpm-lock.yaml package.json apps/composer/package.json && echo same || echo DIFFERENT)"
pnpm --filter @dspack-studio/contracts build:catalogs 2>&1 | tail -1
for k in default experimental local; do
  rm -rf apps/composer/.next
  case $k in
    default) rm -rf apps/composer/out; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled"; rm -rf "$A/rev-default"; cp -r apps/composer/out "$A/rev-default";;
    experimental) rm -rf apps/composer/out-experimental; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; rm -rf "$A/rev-experimental"; cp -r apps/composer/out-experimental "$A/rev-experimental";;
    local) rm -rf apps/composer/out-local; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; rm -rf "$A/rev-local"; cp -r apps/composer/out-local "$A/rev-local";;
  esac
  echo "-- rev $k: $(find "$A/rev-$k" -type f | wc -l) files"
done
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
echo "-- check-default-artifact (again, alone)"; (cd apps/composer && node scripts/check-default-artifact.mjs 2>&1 | tail -2)
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l); done $(date -u +%H:%M:%S) UTC"
