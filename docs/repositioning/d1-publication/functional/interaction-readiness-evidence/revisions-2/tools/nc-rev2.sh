#!/bin/bash
# Second targeted revisions: each negative control one change to the candidate's source (controls-rev2.py), the
# experimental artifact rebuilt, the tests it takes away run in both A2UI projects. The source is restored from HEAD
# after each, and the head's experimental artifact rebuilt at the end. revisions/tools/nc-rev.sh with the new controls.
# Usage: nc-rev2.sh <out dir> <control>...
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
TOOL=$S/rev2/controls-rev2.py
OUT=$1; shift; mkdir -p "$OUT"
FILES="apps/composer/experimental apps/composer/scripts"
restore() { git checkout HEAD -- $FILES; git clean -fdq apps/composer/experimental; }
trap restore EXIT
for NAME in "$@"; do
  restore
  python3 $TOOL "$NAME" || { echo "$NAME: did not apply" | tee -a "$OUT/summary.txt"; continue; }
  PAT=$(python3 $TOOL list | awk -F'\t' -v n="$NAME" '$1==n{print $3}')
  git diff --stat HEAD -- $FILES > "$OUT/$NAME.diffstat.txt"; git diff HEAD -- $FILES > "$OUT/$NAME.diff"
  if ! pnpm --filter composer build:experimental > "$OUT/$NAME.build.txt" 2>&1; then echo "$NAME: build failed" | tee -a "$OUT/summary.txt"; continue; fi
  for P in composer-experimental composer-experimental-a2ui-1.0; do
    ONLY=none EXTRA=composer-interaction-readiness.spec.ts PROJECT=$P TAG=ncr2-$NAME-$P WORKERS=3 IR_OBS="$OUT/$NAME-$P-observations.jsonl" timeout 2400 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list -g "$PAT" > "$OUT/$NAME-$P.txt" 2>&1
    R=$(grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" "$OUT/$NAME-$P.txt" | tr -s ' ' | tr '\n' ' ')
    echo "$NAME [$PAT] $P: $R" | tee -a "$OUT/summary.txt"
  done
done
restore
pnpm --filter composer build:experimental > "$OUT/head-rebuild.txt" 2>&1 && echo "head artifact rebuilt" | tee -a "$OUT/summary.txt"
