#!/bin/bash
# build-exp.sh <label>: the working tree's experimental artifact only, copied aside and made available to the runners.
S=/tmp/claude-0/s/425343739498/scratchpad; cd /home/user/dspack-studio; rm -rf apps/composer/out-experimental apps/composer/.next "$S/art/$1-experimental"
pnpm --filter composer build:experimental 2>&1 | grep -E "rror|Compiled" ; cp -r apps/composer/out-experimental $S/art/$1-experimental && ln -sfn $S/art/$1-experimental $S/serve/apps/composer/$1-experimental
