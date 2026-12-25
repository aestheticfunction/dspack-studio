#!/usr/bin/env bash
# Second review: two of the candidate's original controls on the source as first reviewed (172449a), to compare with the same
# two on the head's source. Built in the second worktree after variants.sh has ended; kept under <art dir>/v2-old-<name>.
# Usage: variants-old.sh <worktree> <art dir> <out dir> <name>...
set -u
WT=$1; A=$2; O=$3; shift 3; mkdir -p "$O"
F=apps/composer/app/views/projects-view.tsx
E=/home/user/dspack-studio/docs/repositioning/d1-publication/functional/project-deletion-safety-evidence/controls
while pgrep -f "variants.sh" > /dev/null; do sleep 5; done
cd "$WT"
for n in "$@"; do
  git checkout -q 172449ac -- $F; git reset -q -- $F
  git apply "$E/$n.diff" || { echo "$(date -u +%H:%M:%SZ) old-$n: the diff does not apply" | tee -a "$O/build.txt"; git checkout -q HEAD -- $F; continue; }
  git diff 172449ac -- $F > "$O/old-$n.diff"
  rm -rf apps/composer/out apps/composer/.next
  pnpm --filter composer build > "$O/old-$n.build.txt" 2>&1
  ok=$(grep -c "Compiled successfully" "$O/old-$n.build.txt")
  git checkout -q HEAD -- $F
  if [ -f apps/composer/out/index.html ]; then rm -rf "$A/v2-old-$n"; mv apps/composer/out "$A/v2-old-$n"; fi
  echo "$(date -u +%H:%M:%SZ) old-$n (on 172449a's source): compiled $ok; lines changed from 172449a $(grep -c '^[-+][^-+]' "$O/old-$n.diff"); artifact $([ -d "$A/v2-old-$n" ] && echo kept || echo MISSING)" | tee -a "$O/build.txt"
done
echo "worktree restored: $(git status --porcelain --untracked-files=no | wc -l) tracked changes" | tee -a "$O/build.txt"
