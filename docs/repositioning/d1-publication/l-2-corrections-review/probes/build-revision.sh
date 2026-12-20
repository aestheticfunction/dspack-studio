#!/usr/bin/env bash
# L-2 targeted review: build the default, experimental and local-only artifacts of the revision d702f80 in the same
# worktree and at the same path where the first review built e588bf1's (probes of 04505a9: build-both.sh), run the
# repository's artifact checks, and copy each output aside. Usage: build-revision.sh <worktree> <art-dir> <log-dir>
set -u
W=$1; A=$2; L=$3
SHA=d702f800fd24c0fb5f10a6f4bd5680b2a0931e27
mkdir -p "$A" "$L"
cd "$W" && git checkout -q --detach "$SHA" && git status --porcelain --untracked-files=no; echo "== revision at $(git rev-parse HEAD) =="
pnpm install --frozen-lockfile > "$L/build-rev-install.txt" 2>&1; echo "install exit $?"
rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
pnpm build:contracts > "$L/build-rev-contracts.txt" 2>&1; echo "contracts exit $?"
pnpm --filter composer build > "$L/build-rev-default.txt" 2>&1; echo "default exit $?"; rm -rf "$A/rev-default"; cp -r apps/composer/out "$A/rev-default"
pnpm --filter composer build:experimental > "$L/build-rev-experimental.txt" 2>&1; echo "experimental exit $?"; rm -rf "$A/rev-experimental"; cp -r apps/composer/out-experimental "$A/rev-experimental"
pnpm --filter composer build:local > "$L/build-rev-local.txt" 2>&1; echo "local exit $?"; rm -rf "$A/rev-local"; cp -r apps/composer/out-local "$A/rev-local"
echo "-- check-default-artifact"; node apps/composer/scripts/check-default-artifact.mjs 2>&1 | tail -3
echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
echo done
