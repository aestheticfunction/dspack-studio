#!/bin/bash
# chain-t.sh: once the artifacts are built: the edge tests before the correction; the controls; the independent review's own probes, unedited, from
# a copy outside the repository; every route and picture measured again; the inspector's own controls from outside their edge; then every suite, the whole
# spec three more times, and last, with nothing else running, the review's moment after the press, at the reviewed head's artifact and at this one.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; O=$S/tr/out; T=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-revisions-evidence/tools
X=composer-experimental; Y=composer-experimental-a2ui-1.0; SPEC=composer-inspector-safety.spec.ts; mkdir -p $O/{failing-first,controls,review,routes,observation,pictures,regression,repeated}
pair() { L=$1 A=$2 P=$3 OUT=$4 SP=$5; shift 5; for V in "$X 0.9.1 0" "$Y 1.0 1"; do read -r PR VV N <<<"$V"; ( IS_OBS=$OUT/$L-$VV.jsonl ACCEPT_OBS=$OUT/$L-$VV-observations.jsonl $S/tools/pw.sh $A $((P+N)) $PR ${W:-2} $SP "$@" > $OUT/$L-$VV.txt 2>&1; echo "$L $VV: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $OUT/$L-$VV.txt | tr -s ' ' | tr '\n' ';')" ) & done; wait; }
until grep -q CONTROLSBUILT $S/tr/builds.txt; do sleep 3; done
for k in "" -experimental -local; do rm -rf apps/composer/out$k; cp -r $S/art/t${k:--default} apps/composer/out$k; done
rm -f $O/failing-first/* $O/controls/*; pair ff x-experimental 4000 $O/failing-first $SPEC -g " E[1-5] [0-9]"
for N in $(python3 $T/controls-t.py list); do case $N in t1-*|t3-*) G=" (E[12]|P[12]) [0-9]+x";; t2-*|t4-*) G=" (E[345]|M1|C1) [0-9]+x";; *) G=" E[345] [0-9]+x";; esac; pair $N nc-$N-experimental 4002 $O/controls $SPEC -g "$G"; done; echo CONTROLS-DONE
export PROBES=$S/tr/revroot/e2e; rm -f $O/review/*
ACCEPT_PART=F ACCEPT_ROUTES=playground,menu,canvas pair finger t-experimental 4004 $O/review zz-accept-finger.spec.ts
ACCEPT_PART=SC ACCEPT_SIZES=280x653,320x568,360x640,390x844,640x360,844x390 pair scroll t-experimental 4006 $O/review zz-accept-is.spec.ts
export PROBES=$S/tr/obsroot/e2e; rm -f $O/observation/* $O/pictures/* $O/routes/*; OBS_SIZES=320x568,360x640,375x548,390x844,844x390,1024x768,1440x900 pair outside t-experimental 4008 $O/observation zz-outside.spec.ts -g "› OBS|OBS (Remove|Withdraw|Restore)"
sweep() { SW=$1; shift; ( export "$@"; pair $SW ${ART:-t-experimental} 4018 $O/sweep zz-sweep.spec.ts -g "SWEEP [cm]" ); }
sweep phones SWEEP_W=280:400:20 SWEEP_H=500:820:80 SWEEP_ROUTES=canvas,menu-restore,menu-withdraw SWEEP_FROM=Sample,project
sweep wider-text SPACING=0.25px SWEEP_W=280:400:20 SWEEP_H=513:693:45; sweep narrower-text SPACING=-0.2px SWEEP_W=280:400:20 SWEEP_H=513:693:45
sweep sideways SWEEP_W=560:860:100 SWEEP_H=320:420:50 SWEEP_FROM=Sample,project
sweep phones-before ART=x-experimental SWEEP_W=280:400:20 SWEEP_H=500:820:80 SWEEP_ROUTES=canvas,menu-restore,menu-withdraw SWEEP_FROM=Sample,project; sweep sideways-before ART=x-experimental SWEEP_W=560:860:100 SWEEP_H=320:420:50 SWEEP_FROM=Sample,project; echo SWEEPS-DONE
SHOTS=$O/pictures $S/tools/pw.sh t-experimental 4010 $X 4 zz-look.spec.ts -g "› LOOK|LOOK [0-9]+x" > $O/pictures.txt 2>&1; tail -1 $O/pictures.txt
export PROBES=$S/x/probes; pair routes t-experimental 4012 $O/routes zz-x-routes.spec.ts; unset PROBES; echo PROBES-DONE
C=playwright.composer-experimental.config.ts; R=$T/regress-t.sh
bash $R exp-0.9.1-1 $C $X 2 4030 --shard=1/2 & bash $R exp-0.9.1-2 $C $X 2 4031 --shard=2/2 & wait
bash $R exp-1.0-1 $C $Y 2 4032 --shard=1/2 & bash $R exp-1.0-2 $C $Y 2 4033 --shard=2/2 & wait
bash $R smoke playwright.composer-smoke.config.ts "" "" ""; bash $R agent playwright.composer-agent.config.ts "" "" ""; bash $R local playwright.composer-local.config.ts "" "" ""; bash $R agent-experimental playwright.composer-agent-experimental.config.ts "" "" ""
{ echo "# pnpm test and pnpm -r typecheck at $(git rev-parse --short HEAD)"; pnpm test 2>&1; echo "EXIT test $?"; pnpm -r typecheck 2>&1; echo "EXIT typecheck $?"; date -u; } > $O/regression/pnpm-test-and-typecheck.txt; grep EXIT $O/regression/pnpm-test-and-typecheck.txt; echo SUITES-DONE
rm -f $O/repeated/*; pair repeat-3 t-experimental 4014 $O/repeated $SPEC --repeat-each=3; echo REPEATS-DONE
export PROBES=$S/x/q2root/e2e; for V in "$X 0.9.1 4050" "$Y 1.0 4051"; do read -r PR VV P <<<"$V"; ( REVIEW_PART=Q2 REVIEW_OBS=$O/review-walk/Q2-$VV.jsonl $S/tools/pw.sh t-experimental $P $PR 1 zz-review-ir.spec.ts -g "Q2 " > $O/review-walk/Q2-$VV.txt 2>&1; echo "Q2 $VV: $(tail -1 $O/review-walk/Q2-$VV.txt)" ) & done; wait; echo WALK-DONE
export PROBES=$S/tr/revroot/e2e; rm -f $O/review/moment*
moment() { L=$1 A=$2 PR=$3; shift 3; env ACCEPT_OBS=$O/review/$L-observations.jsonl "$@" $S/tools/pw.sh $A 4016 $PR 2 zz-accept-window.spec.ts > $O/review/$L.txt 2>&1; echo "$L: $(tail -1 $O/review/$L.txt)"; }
moment moment-before-0.9.1 x-experimental $X ACCEPT_THROTTLE=1; moment moment-0.9.1 t-experimental $X ACCEPT_THROTTLE=1
moment moment-before-1.0 x-experimental $Y ACCEPT_SIZES=360x640 ACCEPT_ROUTES=menu-withdraw-sample,menu-restore-sample; moment moment-1.0 t-experimental $Y ACCEPT_SIZES=360x640 ACCEPT_ROUTES=menu-withdraw-sample,menu-restore-sample
moment moment-slowed-4-0.9.1 t-experimental $X ACCEPT_THROTTLE=4 ACCEPT_SIZES=360x640; moment moment-slowed-6-0.9.1 t-experimental $X ACCEPT_THROTTLE=6 ACCEPT_SIZES=320x568 ACCEPT_ROUTES=menu-restore-sample,menu-withdraw-sample; echo CHAIN-DONE
