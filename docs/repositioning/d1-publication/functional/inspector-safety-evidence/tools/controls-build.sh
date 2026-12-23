#!/bin/bash
# controls-build.sh <out dir>: every control applied alone to the head's source, its experimental artifact built, the source restored.
S=/tmp/claude-0/s/425343739498/scratchpad; O=$1; mkdir -p $O; cd /home/user/dspack-studio
restore() { git checkout -q HEAD -- apps/composer/experimental; }
trap restore EXIT
for N in $(python3 $S/tools/controls.py list | cut -f1); do restore; python3 $S/tools/controls.py $N || { echo "$N: did not apply"; continue; }
  git diff HEAD -- apps/composer/experimental > $O/$N.diff; echo "$N: $($S/tools/build-exp.sh nc-$N | tr -d '\n')"; done
restore; rm -rf apps/composer/out-experimental; cp -r $S/art/head-experimental apps/composer/out-experimental; echo done
