#!/usr/bin/env bash
# Inspector Interaction Safety's closure (adapted from interaction readiness's): build the default artifact at the merge (b7c2a66) and at main before it (a7094c0), in the
# repository directory so bundle paths agree, copying each aside; plus the experimental and local-only artifacts at the merge and
# the isolation checks. Checks out each commit detached and returns to the branch; the closure's untracked files are untouched.
set -u
cd /home/user/dspack-studio
A=/tmp/claude-0/s/425343739498/scratchpad/close/art; mkdir -p $A
rm -rf $A/*
BR=claude/friendly-volta-7nuhht
clean () { rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next; }
git checkout -q b7c2a666817ffbbd9dca0f8e25c46aba9a3b1990; clean
echo "== merge default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/merge-default
echo "== merge experimental =="; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/merge-experimental
echo "== merge local-only =="; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/merge-local
echo "== merge check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
echo "== merge check-experimental-deploy =="; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
git checkout -q a7094c0eb4ffc991405323888fcb8ed7720509d0; clean
echo "== main default ($(git rev-parse HEAD)) =="; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror"; cp -r apps/composer/out $A/main-default
git checkout -q $BR; clean
cp -r $A/merge-default apps/composer/out
echo "back at $(git rev-parse HEAD) on $(git branch --show-current); the merge's default build left in apps/composer/out"
echo done
