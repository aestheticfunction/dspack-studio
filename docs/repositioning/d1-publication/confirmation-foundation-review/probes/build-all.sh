#!/bin/bash
# Review build script: main's default+experimental, then the candidate's three artifacts, all in ONE directory.
set -euo pipefail
S=/tmp/claude-0/s/833622211653/scratchpad
W=$S/wt/candidate
B=$S/builds
mkdir -p $B
cd $W
step(){ echo "=== $(date -u +%T) $*"; }
step "checkout main"; git checkout -q --detach 73948438710dce589c1d00f275f2b4b67181beb1
step install; pnpm install --frozen-lockfile >$B/install.log 2>&1
step contracts; pnpm build:contracts >$B/contracts-main.log 2>&1
step "main default"; pnpm --filter composer build >$B/main-default.log 2>&1; cp -r apps/composer/out $B/main-default
step "main experimental"; pnpm --filter composer build:experimental >$B/main-exp.log 2>&1; cp -r apps/composer/out-experimental $B/main-exp
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/.next
git status --porcelain | head -5
step "checkout candidate"; git checkout -q --detach 5ea3f9b159adc96f8cb0d70dcaa5f3eb7cced45d
pnpm install --frozen-lockfile >$B/install2.log 2>&1
pnpm build:contracts >$B/contracts-cand.log 2>&1
step "cand default"; pnpm --filter composer build >$B/cand-default.log 2>&1; cp -r apps/composer/out $B/cand-default
step "cand experimental"; pnpm --filter composer build:experimental >$B/cand-exp.log 2>&1; cp -r apps/composer/out-experimental $B/cand-exp
step "cand local"; pnpm --filter composer build:local >$B/cand-local.log 2>&1; cp -r apps/composer/out-local $B/cand-local
cp -r $B/main-exp apps/composer/out-main-experimental
git status --porcelain | head -5
git rev-parse HEAD
step done
