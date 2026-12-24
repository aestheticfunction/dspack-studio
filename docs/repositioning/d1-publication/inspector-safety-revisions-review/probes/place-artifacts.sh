#!/usr/bin/env bash
# Inspector Safety revisions review: put the built artifacts and the probes in place in a clean worktree at the revised
# head. out-experimental, out and out-local are the revised head's; out-8124 is the reviewed head's experimental artifact
# and out-base main's (both built by the first review, in the same directory); out-t-<name> the controls built so far.
# The first review's probes are copied unedited from its published directory. No tracked file is changed.
# Usage: place-artifacts.sh <worktree at the revised head> <artifact dir> <this review dir> <first review dir>
set -u
WT=$1; A=$2; NR=$3; RV=$4
cd "$WT/apps/composer" || exit 1
for p in rev-experimental:out-experimental rev-default:out rev-local:out-local head-experimental:out-8124 main-experimental:out-base; do
  [ -d "${p##*:}" ] && [ "$(cat "${p##*:}/.from" 2>/dev/null)" = "${p%%:*}" ] && continue
  rm -rf "${p##*:}"; cp -r "$A/${p%%:*}" "${p##*:}"; echo "${p%%:*}" > "${p##*:}/.from"
done
for d in "$A"/t-*; do n=$(basename "$d"); [ -d "out-$n" ] || cp -r "$d" "out-$n"; done
cd "$WT"
cp "$NR/probes/zz-review.playwright.config.ts" .
cp "$RV"/probes/zz-accept-*.spec.ts "$RV"/probes/zz-review-*.spec.ts e2e/
cp "$NR"/probes/zz-accept2-*.spec.ts e2e/
echo "at $(git rev-parse HEAD); tracked files changed: $(git status --short | grep -v '^??' | wc -l); untracked: $(git status --short | grep -c '^??')"
for d in apps/composer/out*; do echo "$(basename $d): $(find $d -type f | wc -l) files"; done | tr '\n' ';'; echo
