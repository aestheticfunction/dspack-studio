#!/usr/bin/env bash
# Build the three composer artifacts of the working tree, in the repository directory (so bundle paths agree), copying each aside.
# Usage: build-all.sh <label> <artifact dir>
set -u
cd /home/user/dspack-studio
L=$1; A=$2; mkdir -p $A
clean () { rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next; }
clean
echo "== $L ($(git rev-parse HEAD); uncommitted outside docs: $(git status --porcelain -- . ':!docs' | wc -l)) =="
rm -rf $A/$L-*
echo "-- default"; pnpm --filter composer build 2>&1 | grep -E "check-default-artifact|rror|Compiled"; cp -r apps/composer/out $A/$L-default
echo "-- experimental"; pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-experimental $A/$L-experimental
echo "-- local-only"; pnpm --filter composer build:local 2>&1 | grep -E "rror|Compiled"; cp -r apps/composer/out-local $A/$L-local
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -3
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -3
echo done
