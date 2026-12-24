#!/usr/bin/env bash
# build-one.sh <copy 1|2> <controls.py> <names...>: one default artifact for each change, in a scratch copy of the repository
S=/tmp/claude-0/s/388941644046/scratchpad; W=$S/wt$1; T=$2; shift 2; F=apps/composer/app/views/projects-view.tsx
for n in "$@"; do
  cp /home/user/dspack-studio/$F $W/$F; [ "$n" = head ] || python3 -I $T $n $W/$F || { echo "$n NOT APPLIED"; continue; }
  diff -u --label a/$F --label b/$F /home/user/dspack-studio/$F $W/$F > $S/tr/nc/$n.diff
  rm -rf "${W:?}/apps/composer/out"; (cd $W/apps/composer && npx next build > $S/tr/nc/$n.build.log 2>&1)
  if grep -q "Compiled successfully" $S/tr/nc/$n.build.log && [ -f $W/apps/composer/out/index.html ]; then rm -rf "${S:?}/art/nc-$n"; mv $W/apps/composer/out $S/art/nc-$n; echo "$n built"; else echo "$n FAILED"; grep -m3 rror $S/tr/nc/$n.build.log; fi
done
