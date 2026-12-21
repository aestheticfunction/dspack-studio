#!/usr/bin/env bash
# Targeted revisions: the default, experimental and local-only artifacts at the revised head, at 143e516 (the head the
# independent review reviewed) and at 91315e9 (the Recovery UX closure; code identical to main 697aa66), built in the
# repository's own directory (so that paths inside the bundles agree), each copied aside to $A. isolation/build-both.sh
# with a third build; nothing else differs.
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/888723837667/scratchpad/art-rev}
BRANCH=claude/brave-ramanujan-9dup9k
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
rm -rf "$A"/head-* "$A"/r143-* "$A"/base-*
build head
git checkout -q 143e5168 && build r143
git checkout -q 91315e99 && build base
git checkout -q "$BRANCH"
echo "back at $(git rev-parse HEAD) on $(git branch --show-current)"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local
cp -r "$A/head-default" apps/composer/out; cp -r "$A/head-experimental" apps/composer/out-experimental; cp -r "$A/head-local" apps/composer/out-local
echo done
