#!/usr/bin/env bash
# Review: variants of the candidate's default artifact, each the candidate's source with one change to preview-view.tsx,
# built in a second worktree so that the reviewed checkout is never changed. Kept under <art dir>/variant-<name>.
#   at-8289b1a      preview-view.tsx as it was at 8289b1a1, the correction as first made (a cancel scrolls the page back)
#   d7-comes-back   the candidate's own control diff (journey-deletion-safety-evidence/controls/), unedited: the one no test caught
# Usage: pj-variants.sh <worktree at the candidate> <art dir> <out dir> <controls dir> <name>...
set -u
WT=$1; A=$2; O=$3; E=$4; shift 4; mkdir -p "$O"
F=apps/composer/app/views/preview-view.tsx
cd "$WT"
echo "worktree at $(git rev-parse HEAD)" | tee -a "$O/build.txt"
for n in "$@"; do
  git checkout -q HEAD -- $F
  case $n in
    at-8289b1a) git checkout -q 8289b1a1 -- $F; git reset -q -- $F ;;
    *) git apply "$E/$n.diff" || { echo "$n: the candidate's diff does not apply" | tee -a "$O/build.txt"; continue; } ;;
  esac
  git diff -- $F > "$O/$n.diff"
  rm -rf apps/composer/out apps/composer/.next
  pnpm --filter composer build > "$O/$n.build.txt" 2>&1
  ok=$(grep -c "Compiled successfully" "$O/$n.build.txt")
  git checkout -q HEAD -- $F
  if [ -f apps/composer/out/index.html ]; then rm -rf "$A/variant-$n"; mv apps/composer/out "$A/variant-$n"; fi
  echo "$(date -u +%H:%M:%SZ) $n: compiled $ok; lines changed $(grep -c '^[-+][^-+]' "$O/$n.diff"); artifact $([ -d "$A/variant-$n" ] && echo kept || echo MISSING)" | tee -a "$O/build.txt"
done
echo "worktree restored: $(git status --porcelain --untracked-files=no | wc -l) tracked changes" | tee -a "$O/build.txt"
