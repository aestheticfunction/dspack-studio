#!/usr/bin/env bash
# Review's build: the three composer artifacts of the working tree, built in the repository directory, each copied aside.
# Usage: build-all.sh <label> <artifact dir> [default|all]
set -u
cd /home/user/dspack-studio
L=$1; A=$2; W=${3:-all}; mkdir -p "$A"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
echo "== $L: HEAD $(git rev-parse HEAD); uncommitted tracked changes outside docs: $(git status --porcelain --untracked-files=no -- . ':!docs' | wc -l) =="
git status --porcelain --untracked-files=no -- . ':!docs'
rm -rf "$A/$L-default" "$A/$L-experimental" "$A/$L-local"
echo "-- contracts"; pnpm build:contracts 2>&1 | tail -2
echo "-- packages"; pnpm build 2>&1 | grep -E "rror|Done" | tail -3
echo "-- default"; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled|clean"; echo "exit ${PIPESTATUS[0]}"; cp -r apps/composer/out "$A/$L-default"
if [ "$W" = all ]; then
echo "-- experimental"; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; echo "exit ${PIPESTATUS[0]}"; cp -r apps/composer/out-experimental "$A/$L-experimental"
echo "-- local-only"; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; echo "exit ${PIPESTATUS[0]}"; cp -r apps/composer/out-local "$A/$L-local"
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3; echo "exit $?"
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3; echo "exit $?"
fi
echo "done $(date -u +%H:%M:%SZ)"
