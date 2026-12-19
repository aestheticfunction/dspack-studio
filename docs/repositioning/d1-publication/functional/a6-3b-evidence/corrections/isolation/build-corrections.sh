#!/usr/bin/env bash
# A6.3b corrections: build the default, experimental and local-only artifacts at the corrections head and at the
# reviewed head 6c9f2fe, in the repository's own directory (so that paths inside the bundles agree), each output copied
# aside to $A. main's (e2ecfde) artifacts are those A6.3b's own isolation built ($A/base-*), unchanged since.
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/011906504873/scratchpad/art}
BRANCH=claude/eloquent-einstein-lctngn
REVIEWED=6c9f2fe7a9ef3bcce8a268b22b5740a54fda3852
git diff --quiet HEAD || { echo "tree not clean"; exit 2; }
build () { # label
  local label=$1
  rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
  echo "== $label default ($(git rev-parse HEAD)) =="; (pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror" ); cp -r apps/composer/out "$A/$label-default"
  echo "== $label experimental =="; (pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-experimental "$A/$label-experimental"
  echo "== $label local-only =="; (pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-local "$A/$label-local"
  echo "== $label check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
  echo "== $label check-experimental-deploy =="; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
}
rm -rf "$A"/corr-head-* "$A"/corr-6c9-*
build corr-head
git checkout -q "$REVIEWED" && build corr-6c9
git checkout -q "$BRANCH"
echo "back at $(git rev-parse HEAD) on $(git branch --show-current)"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local
cp -r "$A/corr-head-default" apps/composer/out; cp -r "$A/corr-head-experimental" apps/composer/out-experimental; cp -r "$A/corr-head-local" apps/composer/out-local
echo done
