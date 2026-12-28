#!/bin/bash
# The three artifacts of one commit, always built in one folder, so nothing derived from the folder's path differs. $1: label.
S=/tmp/claude-0/s/433716286638/scratchpad; L=$1; W=$S/same
cd $W || exit 1
: > $S/out/$L.progress
git rev-parse HEAD > $S/out/$L.head; git status --porcelain | grep -v '^??' > $S/out/$L.status
pnpm install --frozen-lockfile > $S/out/$L-install.log 2>&1; echo "install $?" >> $S/out/$L.progress
for k in ":out" ":experimental:out-experimental" ":local:out-local"; do
  t=build${k%:*}; o=${k##*:}; [ "$k" = ":out" ] && t=build
  (cd apps/composer && rm -rf .next $o && pnpm run $t) > $S/out/$L-$o.log 2>&1; echo "$t $?" >> $S/out/$L.progress
  rm -rf $S/art/$L/$o; mkdir -p $S/art/$L; cp -r apps/composer/$o $S/art/$L/$o
done
echo done >> $S/out/$L.progress
