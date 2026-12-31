#!/bin/bash
# The three artifacts of one commit, always built in one folder, so nothing derived from the folder's path differs. Usage: build-three.sh <work directory, which holds same/, art/ and out/> <label> <commit>
S=$1; L=$2; cd $S/same || exit 1
git checkout -q --detach $3 && : > $S/out/$L.progress
git rev-parse HEAD > $S/out/$L.head; git status --porcelain | grep -v '^??' > $S/out/$L.status
pnpm install --frozen-lockfile > $S/out/$L-install.log 2>&1; echo "install $?" >> $S/out/$L.progress
pnpm --filter @dspack-studio/contracts build:catalogs > $S/out/$L-contracts.log 2>&1; echo "contracts $?" >> $S/out/$L.progress
for k in build:out build:experimental:out-experimental build:local:out-local; do
  o=${k##*:}; t=${k%:*}
  (cd apps/composer && rm -rf .next $o && pnpm run $t) > $S/out/$L-$o.log 2>&1; echo "$t $?" >> $S/out/$L.progress
  mkdir -p $S/art/$L; cp -r apps/composer/$o $S/art/$L/$o
done
for g in "check-experimental-deploy.mjs --local-artifact" check-experimental-deploy.mjs; do node apps/composer/scripts/$g >> $S/out/$L-guards.txt 2>&1; echo "guard $g: exit $?" >> $S/out/$L.progress; done
[ -e apps/composer/scripts/check-pilot-deploy.mjs ] && { node apps/composer/scripts/check-pilot-deploy.mjs >> $S/out/$L-guards.txt 2>&1; echo "guard check-pilot-deploy.mjs: exit $?" >> $S/out/$L.progress; }
grep -h "check-default-artifact:" $S/out/$L-out.log >> $S/out/$L-guards.txt
echo done >> $S/out/$L.progress
