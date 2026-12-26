#!/usr/bin/env bash
# controls-build.sh <names...>: one experimental artifact for each change of controls.py, built in a scratch worktree (nctree) that holds this checkout's application, copied aside
S=/tmp/claude-0/s/651311929823/scratchpad; R=/home/user/dspack-studio; W=$S/nctree; X=apps/composer/experimental
for n in "$@"; do
  rm -rf "$W/$X"; cp -r $R/$X $W/$X
  python3 -I $S/tools/controls.py $n $W || { echo "$n NOT APPLIED"; continue; }
  (cd $S && diff -ru $R/$X $W/$X | sed "s#$R/#a/#g; s#$W/#b/#g") > $S/nc/$n.diff
  rm -rf $W/apps/composer/out-experimental; (cd $W && pnpm --filter composer build:experimental > $S/nc/$n.build.log 2>&1)
  if [ -f $W/apps/composer/out-experimental/index.html ]; then $S/tools/art.sh nc-$n out-experimental $W; echo "$n built $(date -u +%H:%M:%S)"; else echo "$n FAILED"; grep -m3 rror $S/nc/$n.build.log; fi
done
