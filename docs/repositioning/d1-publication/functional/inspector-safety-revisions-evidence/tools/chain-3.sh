#!/bin/bash
# chain-t.sh: once the artifacts are built: the edge tests before the correction; the controls; the independent review's own probes, unedited, from
# a copy outside the repository; every route and picture measured again; the inspector's own controls from outside their edge; then every suite, the whole
# spec three more times, and last, with nothing else running, the review's moment after the press, at the reviewed head's artifact and at this one.
cd /home/user/dspack-studio; S=/tmp/claude-0/s/425343739498/scratchpad; O=$S/tr/out; T=$PWD/docs/repositioning/d1-publication/functional/inspector-safety-revisions-evidence/tools
X=composer-experimental; Y=composer-experimental-a2ui-1.0; SPEC=composer-inspector-safety.spec.ts; mkdir -p $O/{failing-first,controls,review,routes,observation,pictures,regression,repeated}
pair() { L=$1 A=$2 P=$3 OUT=$4 SP=$5; shift 5; for V in "$X 0.9.1 0" "$Y 1.0 1"; do read -r PR VV N <<<"$V"; ( IS_OBS=$OUT/$L-$VV.jsonl ACCEPT_OBS=$OUT/$L-$VV-observations.jsonl $S/tools/pw.sh $A $((P+N)) $PR ${W:-2} $SP "$@" > $OUT/$L-$VV.txt 2>&1; echo "$L $VV: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' $OUT/$L-$VV.txt | tr -s ' ' | tr '\n' ';')" ) & done; wait; }
until grep -q SUITES-DONE $S/tr/chain.txt; do sleep 3; done
export PROBES=$S/tr/obsroot/e2e; sweep() { SW=$1; shift; ( export "$@"; pair $SW ${ART:-t-experimental} 4018 $O/sweep zz-sweep.spec.ts -g "SWEEP [cm]" ); }
for N in t8-no-space-added t14-scrolled-before-it-settles; do sweep phones-$N ART=nc-$N-experimental SWEEP_W=280:400:20 SWEEP_H=500:820:80 SWEEP_ROUTES=canvas,menu-restore,menu-withdraw SWEEP_FROM=Sample,project; done; unset PROBES; echo CONTROL-SWEEPS-DONE
rm -f $O/repeated/*; pair repeat-3 t-experimental 4014 $O/repeated $SPEC --repeat-each=3; echo REPEATS-DONE
export PROBES=$S/x/q2root/e2e; for V in "$X 0.9.1 4050" "$Y 1.0 4051"; do read -r PR VV P <<<"$V"; ( REVIEW_PART=Q2 REVIEW_OBS=$O/review-walk/Q2-$VV.jsonl $S/tools/pw.sh t-experimental $P $PR 1 zz-review-ir.spec.ts -g "Q2 " > $O/review-walk/Q2-$VV.txt 2>&1; echo "Q2 $VV: $(tail -1 $O/review-walk/Q2-$VV.txt)" ) & done; wait; echo WALK-DONE
export PROBES=$S/tr/revroot/e2e; rm -f $O/review/moment*
moment() { L=$1 A=$2 PR=$3; shift 3; env ACCEPT_OBS=$O/review/$L-observations.jsonl "$@" $S/tools/pw.sh $A 4016 $PR 2 zz-accept-window.spec.ts > $O/review/$L.txt 2>&1; echo "$L: $(tail -1 $O/review/$L.txt)"; }
moment moment-before-0.9.1 x-experimental $X ACCEPT_THROTTLE=1; moment moment-0.9.1 t-experimental $X ACCEPT_THROTTLE=1
moment moment-before-1.0 x-experimental $Y ACCEPT_SIZES=360x640 ACCEPT_ROUTES=menu-withdraw-sample,menu-restore-sample; moment moment-1.0 t-experimental $Y ACCEPT_SIZES=360x640 ACCEPT_ROUTES=menu-withdraw-sample,menu-restore-sample
for N in t8-no-space-added t14-scrolled-before-it-settles t11-placed-once; do moment moment-$N-0.9.1 nc-$N-experimental $X ACCEPT_THROTTLE=1 ACCEPT_SIZES=360x640,320x568; done
moment moment-slowed-4-0.9.1 t-experimental $X ACCEPT_THROTTLE=4 ACCEPT_SIZES=360x640; moment moment-slowed-6-0.9.1 t-experimental $X ACCEPT_THROTTLE=6 ACCEPT_SIZES=320x568 ACCEPT_ROUTES=menu-restore-sample,menu-withdraw-sample; echo CHAIN-DONE
