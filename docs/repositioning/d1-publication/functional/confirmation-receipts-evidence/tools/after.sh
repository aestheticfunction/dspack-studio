#!/bin/bash
# CSA-3, after the regressions: the candidate's experimental artifact is copied aside and served from the copy (builds for the negative controls
# then leave it be); the receipts' spec as it ended, at both A2UI versions; with motion reduced; with CI-like fonts; sweeps; the negative controls.
S=/tmp/claude-0/s/010421114010/scratchpad; R=/home/user/dspack-studio; cd $R; O=$S/after
t() { date -u +"$1 %H:%M:%S" >> $O/times.txt; }
date -u +"start %H:%M:%S" > $O/times.txt
rm -rf apps/composer/out-cand; cp -r apps/composer/out-experimental apps/composer/out-cand
[ -f $O/serve-cand.pid ] && kill $(cat $O/serve-cand.pid) 2>/dev/null; sleep 1
(COMPOSER_OUT_DIR=out-cand PORT=3315 node e2e/serve-composer.mjs > $O/serve-cand.log 2>&1 & echo $! > $O/serve-cand.pid)
sleep 2
run() { # run <tag> <project> <grep or ""> : the receipts' spec against the candidate on 3315
  local tag=$1 project=$2 grep=$3; rm -f $O/$tag.jsonl
  if [ -n "$grep" ]; then TAG=$tag WPORT=3315 ONLY=composer-receipts.spec.ts PROJECT=$project WORKERS=3 CSA_OBS=$O/$tag.jsonl pnpm exec playwright test --config rr.config.ts -g "$grep" > $O/$tag.log 2>&1
  else TAG=$tag WPORT=3315 ONLY=composer-receipts.spec.ts PROJECT=$project WORKERS=3 CSA_OBS=$O/$tag.jsonl pnpm exec playwright test --config rr.config.ts > $O/$tag.log 2>&1; fi
  echo "exit $?" >> $O/$tag.log; t $tag; }
run final-091 composer-experimental ""
run final-10 composer-experimental-a2ui-1.0 ""
CSA_MOTION=reduce run reduced-motion composer-experimental ""
FONTCONFIG_FILE=$S/fc/ci.conf run ci-like-fonts composer-experimental ""
# Each sequence's count, gap and hold come from a number that goes up by one; the suite uses about the first 44 of its 264 values. Turned by 44 at a
# time, the sweeps use the rest.
for n in 44 88 132 176; do CSA_TURN=$n run turn-$n composer-experimental "R1 an|R2 an"; done
CSA_TURN=220 run turn-220-a2ui-1.0 composer-experimental-a2ui-1.0 "R1 an|R2 an"
CSA_TURN=22 CSA_SIZES='[["280x653","tap",[0.5]],["360x640","tap",[0.2,0.8]],["640x320","tap",[0.5]],["1024x768","mouse",[0.3,0.7]],["1920x1080","mouse",[0.5]],["390x844","mouse",[0.5]]]' run other-sizes composer-experimental "R1 an|R2 an"
CSA_TURN=66 CSA_MOTION=reduce FONTCONFIG_FILE=$S/fc/ci.conf run turn-66-reduced-ci-like-fonts composer-experimental "R1 an|R2 an"
t sweeps
# failing first, with the spec as it ended: against main's experimental artifact (served on 3415 from a copy of main's build)
rm -f $O/main-final.jsonl; TAG=main-final WPORT=3415 ONLY=composer-receipts.spec.ts PROJECT=composer-experimental WORKERS=3 CSA_OBS=$O/main-final.jsonl pnpm exec playwright test --config rr.config.ts > $O/main-final.log 2>&1; echo "exit $?" >> $O/main-final.log; t main-final
python3 $S/nc/controls.py > $O/controls.log 2>&1
t controls
# The existing specs that press one of the two Remove controls, or use the outline, again on this build.
(TAG=reg-after ONLY=composer-authoring.spec.ts,composer-v5-journeys.spec.ts WPORT=3315 PROJECT=composer-experimental WORKERS=3 pnpm exec playwright test --config rr.config.ts > $O/regression-after.log 2>&1; echo "exit $?" >> $O/regression-after.log); t regression-after
# the candidate's own build is put back where the build writes, for whoever looks there
rm -rf apps/composer/out-experimental; cp -r apps/composer/out-cand apps/composer/out-experimental
echo done >> $O/times.txt
