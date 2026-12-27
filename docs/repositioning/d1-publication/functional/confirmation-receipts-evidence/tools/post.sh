#!/bin/bash
# post.sh: once the application's change is committed. The copies of other builds are taken out of the app's folder; the three artifacts are built
# from the commit, with their guards; each is compared with main's, and the experimental one with the artifact the tests ran against; the receipts'
# spec is run on the local-only artifact; the unit suite and the type check are run again.
S=/tmp/claude-0/s/010421114010/scratchpad; R=/home/user/dspack-studio; E=$R/docs/repositioning/d1-publication/functional/confirmation-receipts-evidence; O=$S/post; cd $R
t() { date -u +"$1 %H:%M:%S" >> $O/times.txt; }
date -u +"start %H:%M:%S" > $O/times.txt
# The servers of main's and the candidate's copies are stopped, and the copies moved out: nothing but the three builds is in the app's folder.
for f in $S/after/serve-cand.pid; do [ -f $f ] && kill $(cat $f) 2>/dev/null; done; kill 12689 2>/dev/null
# Before the controls' builds go: the page with an id in use all the same, against negative control d (where a held id is not kept from a new example).
if [ -d apps/composer/out-nc-d-id-not-held ] || [ -d apps/composer/out-nc-d ]; then D=$(cd apps/composer && ls -d out-nc-d* | head -1)
  (COMPOSER_OUT_DIR=$D PORT=3532 node e2e/serve-composer.mjs > $O/serve-ncd.log 2>&1 & echo $! > $O/serve-ncd.pid); sleep 2
  TAG=id-in-use WPORT=3532 EXTRA=zz-rr-id-in-use.spec.ts ONLY=none PROJECT=composer-experimental WORKERS=1 pnpm exec playwright test --config rr.config.ts > $O/id-in-use.log 2>&1; echo "exit $?" >> $O/id-in-use.log
  kill $(cat $O/serve-ncd.pid) 2>/dev/null; fi
t id-in-use
rm -rf $S/cand; mkdir -p $S/cand; mv apps/composer/out-cand $S/cand/out-experimental
rm -rf apps/composer/out-main-experimental apps/composer/out-main-local apps/composer/out-nc-*
{
echo "built from $(git rev-parse HEAD), $(git status --porcelain -- apps packages | wc -l) uncommitted application files; node $(node --version)"
pnpm build:contracts > $O/contracts.log 2>&1; echo "build:contracts exit $?"
for v in "build out" "build:experimental out-experimental" "build:local out-local"; do set -- $v
  rm -rf apps/composer/$2; pnpm --filter composer $1 > $O/$2.log 2>&1; echo "$1 exit $?"; rm -rf $S/final/$2; cp -r apps/composer/$2 $S/final/$2; done
node apps/composer/scripts/check-default-artifact.mjs; echo "default guard exit $?"
node apps/composer/scripts/check-experimental-deploy.mjs; echo "experimental guard exit $?"
node apps/composer/scripts/check-experimental-deploy.mjs --local-artifact; echo "local guard exit $?"
} > $E/isolation/builds-here.txt 2>&1
t builds
W=$S/tools/what-changed.py
{ echo "# the default (production) artifact: main's (efa45d91, built here) against this commit's"; python3 -I $W $S/baseline/out $S/final/out; echo "exit $?"; } > $E/isolation/default.txt 2>&1
{ echo "# the experimental artifact: main's against this commit's"; python3 -I $W $S/baseline/out-experimental $S/final/out-experimental; echo "exit $?"; } > $E/isolation/experimental.txt 2>&1
{ echo "# the local-only artifact: main's against this commit's"; python3 -I $W $S/baseline/out-local $S/final/out-local; echo "exit $?"; } > $E/isolation/local.txt 2>&1
{ echo "# the experimental artifact the browser tests ran against (built before the commit, from the same source) against this commit's"; python3 -I $W $S/cand/out-experimental $S/final/out-experimental; echo "exit $?"; } > $E/isolation/tested-artifact-is-this-commit.txt 2>&1
t compared
# The receipts' spec on the local-only artifact, served as files (no runner: the spec needs none).
(COMPOSER_OUT_DIR=out-local PORT=3515 node e2e/serve-composer.mjs > $O/serve-local.log 2>&1 & echo $! > $O/serve-local.pid); sleep 2
rm -f $O/local-only.jsonl; TAG=local-only WPORT=3515 ONLY=composer-receipts.spec.ts PROJECT=composer-experimental WORKERS=3 CSA_OBS=$O/local-only.jsonl pnpm exec playwright test --config rr.config.ts > $O/local-only.log 2>&1; echo "exit $?" >> $O/local-only.log
kill $(cat $O/serve-local.pid) 2>/dev/null
t local-only
(pnpm --filter composer test > $S/unit-final.log 2>&1; echo "exit $?" >> $S/unit-final.log); t unit
(pnpm -r typecheck > $O/typecheck.log 2>&1; echo "exit $?" >> $O/typecheck.log); t typecheck
echo done >> $O/times.txt
