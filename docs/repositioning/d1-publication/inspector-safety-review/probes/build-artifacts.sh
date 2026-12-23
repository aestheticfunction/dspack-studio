#!/usr/bin/env bash
# Inspector Safety acceptance review: build the artifacts at main, the two intermediate baselines and the head in one
# worktree directory (so paths inside the bundles agree), each output copied aside to <artifact dir>/<label>-<kind>.
# main and head: default, experimental, local-only. 5d15c3f and 6a3ac10: experimental only (failing-first baselines).
# Usage: build-all.sh <worktree> <artifact dir>
set -u
WT=$1; A=$2
cd "$WT"; mkdir -p "$A"
one () { local label=$1 sha=$2 kinds=$3
  git checkout -q --detach "$sha" || exit 1
  echo "== $label at $(git rev-parse HEAD); $(date -u +%H:%M:%S) UTC; lockfile against head: $(git diff --quiet 8124f74 HEAD -- pnpm-lock.yaml package.json apps/composer/package.json && echo same || echo DIFFERENT)"
  for k in $kinds; do
    rm -rf apps/composer/.next
    case $k in
      default) rm -rf apps/composer/out; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled"; rm -rf "$A/$label-default"; cp -r apps/composer/out "$A/$label-default";;
      experimental) rm -rf apps/composer/out-experimental; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; rm -rf "$A/$label-experimental"; cp -r apps/composer/out-experimental "$A/$label-experimental";;
      local) rm -rf apps/composer/out-local; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; rm -rf "$A/$label-local"; cp -r apps/composer/out-local "$A/$label-local";;
    esac
    echo "-- $label $k: $(find "$A/$label-$k" -type f | wc -l) files"
  done
}
pnpm --filter @dspack-studio/contracts build:catalogs 2>&1 | tail -1
one main a7094c0eb4ffc991405323888fcb8ed7720509d0 "default experimental local"
one 5d15c3f 5d15c3fc "experimental"
one 6a3ac10 6a3ac108 "experimental"
one head 8124f74414e6f1785f62c032a2ad893577c98c55 "default experimental local"
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
echo "-- check-default-artifact (again, alone)"; (cd apps/composer && node scripts/check-default-artifact.mjs 2>&1 | tail -2)
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l); done $(date -u +%H:%M:%S) UTC"
