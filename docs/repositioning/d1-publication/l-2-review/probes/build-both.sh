#!/usr/bin/env bash
# L-2 review: build the default, experimental and local-only artifacts of the head e588bf1 and of the base 59ccf00
# in ONE worktree (so paths inside the bundles agree), each output copied aside. Usage: build-both.sh <repo> <worktree> <art-dir> <log-dir>
set -u
REPO=$1; W=$2; A=$3; L=$4
HEAD_SHA=e588bf1c87129b53222bb2e15ef09884f9b5043f
BASE_SHA=59ccf00b26e90e3676872ce2b471c270dbc13741
mkdir -p "$A" "$L"
[ -d "$W" ] || git -C "$REPO" worktree add -f --detach "$W" "$HEAD_SHA" >/dev/null 2>&1
build () { # label sha
  local label=$1 sha=$2
  cd "$W" && git checkout -q --detach "$sha" && git status --porcelain | grep -v '^??' ; echo "== $label at $(git rev-parse HEAD) =="
  pnpm install --frozen-lockfile > "$L/build-$label-install.txt" 2>&1; echo "install exit $?"
  rm -rf apps/composer/out apps/composer/out-experimental apps/composer/out-local apps/composer/.next
  pnpm build:contracts > "$L/build-$label-contracts.txt" 2>&1; echo "contracts exit $?"
  pnpm --filter composer build > "$L/build-$label-default.txt" 2>&1; echo "default exit $?"; rm -rf "$A/$label-default"; cp -r apps/composer/out "$A/$label-default"
  pnpm --filter composer build:experimental > "$L/build-$label-experimental.txt" 2>&1; echo "experimental exit $?"; rm -rf "$A/$label-experimental"; cp -r apps/composer/out-experimental "$A/$label-experimental"
  pnpm --filter composer build:local > "$L/build-$label-local.txt" 2>&1; echo "local exit $?"; rm -rf "$A/$label-local"; cp -r apps/composer/out-local "$A/$label-local"
  echo "-- check-default-artifact"; node apps/composer/scripts/check-default-artifact.mjs 2>&1 | tail -3
  echo "-- check-experimental-deploy --local-artifact"; node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact 2>&1 | tail -4
  echo "-- check-experimental-deploy"; node apps/composer/scripts/check-experimental-deploy.mjs 2>&1 | tail -4
}
build head "$HEAD_SHA"
build base "$BASE_SHA"
cd "$W" && git checkout -q --detach "$HEAD_SHA"; echo "worktree back at $(git rev-parse HEAD)"
echo done
