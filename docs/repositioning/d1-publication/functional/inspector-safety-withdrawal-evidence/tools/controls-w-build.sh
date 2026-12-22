#!/bin/bash
# controls-w-build.sh <out dir>: every control applied alone to the committed source, its experimental artifact built, the source restored.
S=/tmp/claude-0/s/425343739498/scratchpad; O=$1; cd /home/user/dspack-studio; T=docs/repositioning/d1-publication/functional/inspector-safety-withdrawal-evidence/tools
restore() { git checkout -q HEAD -- apps/composer/experimental; }
trap restore EXIT
for N in $(python3 $T/controls-w.py list); do restore; python3 $T/controls-w.py $N || continue; git diff HEAD -- apps/composer/experimental > $O/$N.diff; echo "$N: $($S/tools/build-exp.sh nc-$N | tr -d '\n')"; done; restore; echo done
