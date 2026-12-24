#!/usr/bin/env bash
# Second review: variants of the head's default artifact, each the head's source with one change, built in a second worktree
# so that the reviewed checkout is never changed. Kept under <art dir>/v2-<name>.
#   at-00bf1b1     projects-view.tsx as it was at 00bf1b1, the correction as first made (project cards still lift)
#   n*, m*, c*     the candidate's own control diffs (revisions evidence, controls/), unedited, applied to the HEAD's source
# Usage: variants.sh <worktree> <art dir> <out dir> <name>...
set -u
WT=$1; A=$2; O=$3; shift 3; mkdir -p "$O"
F=apps/composer/app/views/projects-view.tsx
E=/home/user/dspack-studio/docs/repositioning/d1-publication/functional/project-deletion-safety-revisions-evidence/controls
cd "$WT"
for n in "$@"; do
  git checkout -q HEAD -- $F
  case $n in
    at-00bf1b1) git checkout -q 00bf1b11 -- $F; git reset -q -- $F ;;
    *) git apply "$E/$n.diff" || { echo "$(date -u +%H:%M:%SZ) $n: the candidate's diff does not apply to the head's source" | tee -a "$O/build.txt"; continue; } ;;
  esac
  git diff -- $F > "$O/$n.diff"
  rm -rf apps/composer/out apps/composer/.next
  pnpm --filter composer build > "$O/$n.build.txt" 2>&1
  ok=$(grep -c "Compiled successfully" "$O/$n.build.txt")
  git checkout -q HEAD -- $F
  if [ -f apps/composer/out/index.html ]; then rm -rf "$A/v2-$n"; mv apps/composer/out "$A/v2-$n"; fi
  echo "$(date -u +%H:%M:%SZ) $n: compiled $ok; lines changed $(grep -c '^[-+][^-+]' "$O/$n.diff"); artifact $([ -d "$A/v2-$n" ] && echo kept || echo MISSING)" | tee -a "$O/build.txt"
done
echo "worktree restored: $(git status --porcelain --untracked-files=no | wc -l) tracked changes" | tee -a "$O/build.txt"
