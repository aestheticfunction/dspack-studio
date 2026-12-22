#!/usr/bin/env bash
# Second targeted revisions: the default, experimental and local-only artifacts of the working tree's code, built in the
# repository's own directory (so that paths inside the bundles agree), each copied aside to $A/<label>-*, with the
# deployment checks; then the three put back in place for the browser suites. revisions/tools/build-three.sh, one build
# a call. Usage: build-one.sh <label>
set -u
cd /home/user/dspack-studio
A=${A:-/tmp/claude-0/s/888723837667/scratchpad/art-rev2}
label=$1
mkdir -p "$A"; rm -rf "$A/$label"-*
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
echo "== $label default (HEAD $(git rev-parse HEAD); source changes: $(git status --short apps packages | wc -l)) =="; (pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror" ); cp -r apps/composer/out "$A/$label-default"
echo "== $label experimental =="; (pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-experimental "$A/$label-experimental"
echo "== $label local-only =="; (pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled" ); cp -r apps/composer/out-local "$A/$label-local"
echo "== $label check-experimental-deploy --local-artifact =="; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
echo "== $label check-experimental-deploy =="; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
echo "built $label at $(date -u +%H:%M:%S) UTC"
