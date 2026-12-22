#!/usr/bin/env bash
# Interaction readiness: build the default, experimental and local-only artifacts at this branch's head and at the base
# 91315e9 (the Recovery UX closure; code identical to main 697aa66), in the repository's own directory (so that paths
# inside the bundles agree), each output copied aside to $A. Copied from recovery-ux-evidence/isolation/build-both.sh;
# only the paths, the branch and the base differ.
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/888723837667/scratchpad/art}
BRANCH=claude/brave-ramanujan-9dup9k
BASE=91315e99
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
