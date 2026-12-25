#!/usr/bin/env bash
# build-one.sh <copy> <names...>: one default artifact for each change of controls.py, in a scratch copy of the repository
S=/tmp/claude-0/s/764485269694/scratchpad; W=$S/$1; shift; F=apps/composer/app/views/preview-view.tsx
for n in "$@"; do
  cp /home/user/dspack-studio/$F $W/$F; python3 -I $S/tools/controls.py $n $W/$F || { echo "$n NOT APPLIED"; continue; }
  diff -u --label a/$F --label b/$F /home/user/dspack-studio/$F $W/$F > $S/nc/$n.diff
  rm -rf "${W:?}/apps/composer/out"; (cd $W/apps/composer && npx next build > $S/nc/$n.build.log 2>&1)
  if grep -q "Compiled successfully" $S/nc/$n.build.log && [ -f $W/apps/composer/out/index.html ]; then rm -rf "${S:?}/art/nc-$n"; mv $W/apps/composer/out $S/art/nc-$n; ln -sfn $S/art/nc-$n $S/serve/apps/composer/nc-$n; echo "$n built $(date -u +%H:%M:%S)"; else echo "$n FAILED"; grep -m3 rror $S/nc/$n.build.log; fi
done
