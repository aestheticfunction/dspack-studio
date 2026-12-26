#!/bin/bash
# Re-review build: the corrected candidate's three artifacts, in the same directory as before; the previous candidate's experimental artifact kept beside them.
set -euo pipefail
S=/tmp/claude-0/s/833622211653/scratchpad
W=$S/wt/candidate; B=$S/builds
cd $W
step(){ echo "=== $(date -u +%T) $*"; }
[ -d apps/composer/out-prev-experimental ] || cp -r $B/cand-exp apps/composer/out-prev-experimental
step "checkout corrected"; git checkout -q --detach a583fe58e6f2284148fd48f60a5685c3740e0cc3
git status --porcelain | grep -v '^??' | head -5 || true
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
step "experimental"; pnpm --filter composer build:experimental >$B/rr-exp.log 2>&1; rm -rf $B/rr-exp; cp -r apps/composer/out-experimental $B/rr-exp
step "default"; pnpm --filter composer build >$B/rr-default.log 2>&1; rm -rf $B/rr-default; cp -r apps/composer/out $B/rr-default
step "local"; pnpm --filter composer build:local >$B/rr-local.log 2>&1; rm -rf $B/rr-local; cp -r apps/composer/out-local $B/rr-local
git rev-parse HEAD
step done
