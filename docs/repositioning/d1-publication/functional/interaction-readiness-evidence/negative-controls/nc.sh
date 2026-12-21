#!/bin/bash
# Each negative control: one change to the head source, the experimental artifact rebuilt, the tests it takes away
# run in both A2UI projects. "baseline-sources" puts the six source files back as at 91315e9 (the specs stay at head).
# The source is restored from HEAD after each, and the head artifact rebuilt at the end.
cd /home/user/dspack-studio
S=/tmp/claude-0/s/888723837667/scratchpad
OUT=$S/nc/out; mkdir -p $OUT
FILES="apps/composer/experimental apps/composer/scripts"
restore() { git checkout HEAD -- $FILES; git clean -fdq apps/composer/experimental; }
trap restore EXIT
for NAME in "$@"; do
  restore
  if [ "$NAME" = "baseline-sources" ]; then
    git checkout 91315e99 -- apps/composer/experimental/portability/words.ts apps/composer/experimental/shell/focus-later.ts apps/composer/experimental/shell/projects-home.tsx apps/composer/experimental/workspace/library.tsx apps/composer/scripts/check-default-artifact.mjs
    rm -f apps/composer/experimental/workspace/sticky-clearance.ts
    PAT="${BASE_PAT:-K4 |P4 390x844}"
  elif [ "$NAME" = "nc-i4-second-design" ]; then
    # I4-D1 as first committed (e7d8ec5): the padding chosen by where focus arrives, and no rule for a confirmation
    # with focus in it.
    git show e7d8ec5e:apps/composer/experimental/workspace/sticky-clearance.ts > apps/composer/experimental/workspace/sticky-clearance.ts
    PAT="P3 "
  else
    python3 $S/nc/controls.py "$NAME" || { echo "$NAME: did not apply" | tee -a $OUT/summary.txt; continue; }
    PAT=$(python3 $S/nc/controls.py list | awk -F'\t' -v n="$NAME" '$1==n{print $3}')
  fi
  git diff --stat HEAD -- $FILES > $OUT/$NAME.diffstat.txt; git diff HEAD -- $FILES > $OUT/$NAME.diff
  if ! pnpm --filter composer build:experimental > $OUT/$NAME.build.txt 2>&1; then echo "$NAME: build failed" | tee -a $OUT/summary.txt; continue; fi
  for P in composer-experimental composer-experimental-a2ui-1.0; do
    ONLY=none EXTRA=composer-interaction-readiness.spec.ts PROJECT=$P TAG=nc-$NAME-$P WORKERS=3 IR_REPEAT=${IR_REPEAT:-25} timeout 1500 pnpm exec playwright test --config $S/tools/wrapper.config.ts --reporter=list -g "$PAT" > $OUT/$NAME-$P.txt 2>&1
    R=$(grep -E "^\s+[0-9]+ (passed|failed|flaky|skipped)" $OUT/$NAME-$P.txt | tr -s ' ' | tr '\n' ' ')
    echo "$NAME [$PAT] $P: $R" | tee -a $OUT/summary.txt
  done
done
restore
pnpm --filter composer build:experimental > $OUT/head-rebuild.txt 2>&1 && echo "head artifact rebuilt" | tee -a $OUT/summary.txt
