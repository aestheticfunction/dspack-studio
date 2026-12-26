#!/usr/bin/env bash
# build-three.sh <checkout> <label>: the three artifacts of a checkout and their guards, copied aside as <label>-default, -experimental, -local
S=/tmp/claude-0/s/651311929823/scratchpad; cd "$1" || exit 1; L=$2
echo "built from $(git rev-parse HEAD), $(git status --porcelain -- apps packages | wc -l) uncommitted application files; node $(node --version)"
pnpm build:contracts > $S/logs/b3-$L-contracts.log 2>&1; echo "build:contracts exit $?"
for v in "build out default" "build:experimental out-experimental experimental" "build:local out-local local"; do set -- $v
  rm -rf apps/composer/$2; pnpm --filter composer $1 > $S/logs/b3-$L-$3.log 2>&1; echo "$1 exit $?"; $S/tools/art.sh $L-$3 $2 "$PWD"; done
node apps/composer/scripts/check-default-artifact.mjs; echo "default guard exit $?"
node apps/composer/scripts/check-experimental-deploy.mjs; echo "experimental guard exit $?"
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact; echo "local guard exit $?"
