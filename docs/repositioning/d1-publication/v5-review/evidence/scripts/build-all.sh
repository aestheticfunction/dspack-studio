#!/bin/bash
W=/tmp/claude-0/s/849537705084/scratchpad/r13; cd /home/user/dspack-studio
: > $W/build.status
one() { # name sha targets...
  local name=$1 sha=$2; shift 2
  git checkout -q --detach $sha || { echo "$name checkout:FAIL" >> $W/build.status; return; }
  mkdir -p $W/$name/art
  pnpm install --offline --frozen-lockfile > $W/logs/$name-install.log 2>&1; echo "$name install:$?" >> $W/build.status
  pnpm build > $W/logs/$name-pkg.log 2>&1; echo "$name pkg:$?" >> $W/build.status
  pnpm build:contracts >> $W/logs/$name-pkg.log 2>&1; echo "$name contracts:$?" >> $W/build.status
  for t in "$@"; do
    case $t in
      exp) pnpm --filter composer build:experimental > $W/logs/$name-exp.log 2>&1; echo "$name exp:$?" >> $W/build.status; rm -rf $W/$name/art/exp; cp -r apps/composer/out-experimental $W/$name/art/exp;;
      default) pnpm --filter composer build > $W/logs/$name-default.log 2>&1; echo "$name default:$?" >> $W/build.status; rm -rf $W/$name/art/default; cp -r apps/composer/out $W/$name/art/default;;
      local) pnpm --filter composer build:local > $W/logs/$name-local.log 2>&1; echo "$name local:$?" >> $W/build.status; rm -rf $W/$name/art/local; cp -r apps/composer/out-local $W/$name/art/local;;
      web) pnpm --filter web build > $W/logs/$name-web.log 2>&1; echo "$name web:$?" >> $W/build.status; rm -rf $W/$name/art/web; cp -r apps/web/out $W/$name/art/web;;
    esac
  done
  echo "$name done $(git rev-parse --short HEAD)" >> $W/build.status
}
one v5 0f7dbdc0df06d43af0b060903a3584fe33e0d06a exp default local
one layer 5b74274193c1b446139da06ac91b0313cb401c4a exp default web
one d4 4a0f2f1b5c047b1b3a012ef9d34c027b8f760080 default exp
one main 90bb018945b94038364da90a6495c50e1d434ab9 web
echo ALLDONE >> $W/build.status
