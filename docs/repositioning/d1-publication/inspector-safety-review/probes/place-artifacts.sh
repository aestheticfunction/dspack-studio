#!/usr/bin/env bash
# Inspector Safety acceptance review: put the built artifacts and the probes in place in the worktree at the head.
# out-experimental, out and out-local are the head's (left by build-all.sh); out-base is main's experimental artifact,
# out-5d15 and out-6a3a the two intermediate baselines', out-base-default main's default artifact.
# Usage: place-artifacts.sh <worktree at the head> <artifact dir> <review dir>
set -u
WT=$1; A=$2; RV=$3
cd "$WT/apps/composer" || exit 1
for p in main-experimental:out-base 5d15c3f-experimental:out-5d15 6a3ac10-experimental:out-6a3a main-default:out-base-default main-local:out-base-local; do
  rm -rf "${p##*:}"; cp -r "$A/${p%%:*}" "${p##*:}"
done
cd "$WT"
cp "$RV/probes/zz-review.playwright.config.ts" .
cp "$RV"/probes/zz-*.spec.ts e2e/
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l); untracked: $(git status --short | grep -c '^??')"
for d in out out-experimental out-local out-base out-5d15 out-6a3a out-base-default out-base-local; do echo "$d: $(find apps/composer/$d -type f | wc -l) files, BUILD_ID $(cat apps/composer/$d/BUILD_ID 2>/dev/null || ls apps/composer/$d/_next/static | grep -v 'chunks\|css\|media' | head -1)"; done
