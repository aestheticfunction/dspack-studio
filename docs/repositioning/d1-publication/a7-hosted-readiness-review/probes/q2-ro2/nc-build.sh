#!/bin/bash
# Builds the four negative-control artifacts, one after another, in the scratch worktree, and moves each beside the candidate's artifact.
S=/tmp/claude-0/s/895082739755/scratchpad; NC=$S/wt-q2ro2-nc; DEST=$S/wt-q2ro2/apps/composer; OUT=$S/review/outputs/q2-ro2/controls
cd $NC || exit 1
for v in a b c d; do
  git checkout -q -- apps && python3 -I $S/review/probes/q2-ro2/nc-patch.py $NC $v || { echo "patch $v failed"; exit 1; }
  git diff -- apps > $OUT/control-$v.applied.diff
  rm -rf apps/composer/out-experimental
  pnpm --filter composer build:experimental > $S/work/build-nc-$v.log 2>&1; echo "variant $v build exit $?"
  rm -rf $DEST/out-nc$v && mv apps/composer/out-experimental $DEST/out-nc$v
  git checkout -q -- apps
done
git status --short | head
