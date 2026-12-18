#!/usr/bin/env bash
# Build the default, experimental and local-only artifacts at the checkpoint and at the head, in this directory.
set -u
cd /home/user/dspack-studio
A=/tmp/claude-0/s/168696164418/scratchpad/art
HEAD_SHA=$(git rev-parse HEAD)
build () { # label
  local label=$1
  rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
  echo "== $label default ($(git rev-parse HEAD)) =="; (pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror" ); cp -r apps/composer/out $A/$label-default
  echo "== $label experimental =="; (pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-experimental $A/$label-experimental
  echo "== $label local-only =="; (pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-local $A/$label-local
  echo "== $label check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
  echo "== $label check-experimental-deploy =="; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
}
rm -rf $A/*
build head
git checkout -q 64587c7 && build base
git checkout -q claude/loving-albattani-nqim54
echo "back at $(git rev-parse HEAD) (was $HEAD_SHA)"
# leave the head's experimental build in place for the browser regressions
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local
cp -r $A/head-default apps/composer/out; cp -r $A/head-experimental apps/composer/out-experimental; cp -r $A/head-local apps/composer/out-local
echo done
