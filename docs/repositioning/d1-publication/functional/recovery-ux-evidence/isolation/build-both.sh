#!/usr/bin/env bash
# R-1: build the default, experimental and local-only artifacts at this branch's head and at the base 4e6d683 (code
# identical to main 0f6dd7b), in the repository's own directory (so that paths inside the bundles agree), each output
# copied aside to $A. Adapted from l-2-evidence/isolation/build-both.sh.
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/100099755910/scratchpad/art}
BRANCH=claude/determined-hypatia-sehtfo
BASE=4e6d683b23c3dc1c19e2e0449249349cf35d4c04
mkdir -p "$A"
build () { # label
  local label=$1
  rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
  echo "== $label default ($(git rev-parse HEAD)) =="; (pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror" ); cp -r apps/composer/out "$A/$label-default"
  echo "== $label experimental =="; (pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-experimental "$A/$label-experimental"
  echo "== $label local-only =="; (pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-local "$A/$label-local"
  echo "== $label check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
  echo "== $label check-experimental-deploy =="; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
}
rm -rf "$A"/head-* "$A"/base-*
build head
git checkout -q "$BASE" && build base
git checkout -q "$BRANCH"
echo "back at $(git rev-parse HEAD) on $(git branch --show-current)"
# Leave the head's artifacts in place for the browser runs.
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local
cp -r "$A/head-default" apps/composer/out; cp -r "$A/head-experimental" apps/composer/out-experimental; cp -r "$A/head-local" apps/composer/out-local
echo done
