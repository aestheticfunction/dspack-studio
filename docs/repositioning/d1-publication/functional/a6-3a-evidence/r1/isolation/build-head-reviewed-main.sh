#!/usr/bin/env bash
# A6.3a supplemental (R-1): build the default, experimental and local-only artifacts at the corrected head, at the
# reviewed head (a3acba2) and at main (fbe5a5e), in the repository directory (so bundle paths agree), copying each
# output aside. Tracked changes in the working tree (documentation only) are stashed while another commit is checked
# out and restored after; nothing else is touched. Adapted from the corrections' build-head-main.sh.
set -u
cd /home/user/dspack-studio
A=/tmp/claude-0/s/168696164418/scratchpad/r1/art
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
STASHED=0; if [ -n "$(git status --porcelain --untracked-files=no)" ]; then git stash push -q && STASHED=1; fi
git checkout -q a3acba2a198e7d024b8b24191a48e07264245e15 && build reviewed
git checkout -q fbe5a5ec873183c512ba8c423c8b03e8059b4cda && build main
git checkout -q claude/loving-albattani-nqim54
[ $STASHED = 1 ] && git stash pop -q
echo "back at $(git rev-parse HEAD) (was $HEAD_SHA)"; git status --short | head
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local
cp -r $A/head-default apps/composer/out; cp -r $A/head-experimental apps/composer/out-experimental; cp -r $A/head-local apps/composer/out-local
echo done
