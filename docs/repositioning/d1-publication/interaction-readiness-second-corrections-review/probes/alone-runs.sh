#!/usr/bin/env bash
# Interaction-readiness second corrections review: the runs that depend on presses and on time, one after another
# with nothing else of this review running (it first waits for the pids given).
#   1. this review's probe zz-review-tr3.spec.ts at the head, both A2UI versions (S, W, K, U; D; DT; T);
#   2. the same probe's D, W, K and T, fewer targets, at the artifacts of a520dda, 143e516 and main (A2UI 0.9.1);
#   3. the previous review's pointer probes, unedited, at the head, both versions: zz-review-tr-pointer.spec.ts (five
#      times a case), zz-review-tr-label.spec.ts (five), and parts M1 and M2 of zz-review-tr.spec.ts;
#   4. RU-RL-1a (the original probe's part A1, a hundred presses a case) at the head, both versions;
#   5. the V5 drawing budget, a520dda's artifact and the head's alternately, three times each, one worker.
#   6. the confirmations at the head: Remove pressed once at every place against the bar (part C, the mouse, both
#      versions; part CT, taps, A2UI 0.9.1), at eight window sizes;
#   7. the same at main's artifact (C and CT) and at 143e516's and a520dda's (C), A2UI 0.9.1;
#   8. the double press for real (parts CX and CXT) at the head (both versions) and at main, 143e516 and a520dda
#      (A2UI 0.9.1), at the sizes named in CXGREP (a Playwright -g pattern);
#  10. part C for the one state other declarations depend on, at eight more window sizes, at the head and at main's,
#      143e516's and a520dda's artifacts (A2UI 0.9.1);
#   9. at the head, both versions: ordinary repeated use (part R, twice a case), and part D again for Later alone (the
#      probe as first run let an earlier trial disable it; see outputs/repeat/probe-versions/).
#  11. a dragged selection stage by stage (part TD, twice a case) at the head (both versions) and at main's artifact.
# The probe copy run is T3 (default zz-review-tr3.spec.ts). The runs published were made while the probe grew: the
# first line of each run in outputs/alone-progress.txt was written by an earlier form of this script, which always
# named the default copy; where a later copy was run (T3=zz-review-tr3.next.spec.ts) a bracketed line there says so,
# and outputs/repeat/probe-versions/ has the differences. The progress file was at times written by two runs at once.
# Usage: alone-runs.sh <worktree at the head; out-a520, out-143, out-base in place> <review dir> <scratch dir> <steps, e.g. 1,2> [pids]
set -u
WT=$1; D=$2; SCR=$3; STEPS=$4; shift 4
does () { case ",$STEPS," in *,$1,*) return 0;; esac; return 1; }
for p in "$@"; do while kill -0 "$p" 2>/dev/null; do sleep 20; done; done
cd "$WT"; mkdir -p "$SCR"
Q=$D/outputs/alone-progress.txt
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
run () { local out=$1 label=$2 spec=$3; shift 3
  mkdir -p "$D/outputs/$out"
  echo "$(date -u +%H:%M:%S) UTC: $out/$label" | tee -a "$Q"
  rm -f "$D/outputs/$out/$label-observations.jsonl"
  env REVIEW_PORT=${ALONE_PORT:-3320} REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=$spec REVIEW_OBS="$D/outputs/$out/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$D/outputs/$out/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$D/outputs/$out/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$Q"
}
T3=${T3:-zz-review-tr3.spec.ts}
echo "steps $STEPS; worktree at $(git rev-parse HEAD); $T3 sha256 $(sha256sum e2e/$T3 | cut -c1-64)" | tee -a "$Q"
MORE=390x664,375x667,375x548,412x732,360x740,360x800,414x896,820x1180
FEW=new-field-required,new-field-cancel,state-row-second,state-description-input,inspect-input-nameInput,edit-summary,state-remove,data-field-caption-remove,state-later
if does 1; then
run repeat inventory-at-head $T3 REVIEW_PART=S,W,K,U1,U2,U3,U4 REVIEW_N=3 $PW
run repeat presses-at-head $T3 REVIEW_PART=D REVIEW_N=1 $PW
run repeat taps-at-head $T3 REVIEW_PART=DT REVIEW_N=1 $PW
run repeat selection-at-head $T3 REVIEW_PART=T REVIEW_N=2 $PW
fi; if does 2; then
for a in a520dda:out-a520 143e516:out-143 main:out-base; do
  run repeat presses-at-${a%%:*} $T3 REVIEW_OUT_DIR=${a##*:} REVIEW_PROJECT=composer-experimental REVIEW_PART=D,DT,W,K REVIEW_N=1 REVIEW_ONLY_TARGETS=$FEW $PW -g "390x844"
  run repeat selection-at-${a%%:*} $T3 REVIEW_OUT_DIR=${a##*:} REVIEW_PROJECT=composer-experimental REVIEW_PART=T REVIEW_N=2 $PW -g "390x844"
done
fi; if does 3; then
run pointer pointer-at-head zz-review-tr-pointer.spec.ts REVIEW_WORKERS=1 REVIEW_N=5 $PW
run pointer label-at-head zz-review-tr-label.spec.ts REVIEW_WORKERS=1 REVIEW_N=5 $PW
run pointer tr-pointer-at-head zz-review-tr.spec.ts REVIEW_PART=M1,M2 $PW
fi; if does 4; then
run rl rl1a-at-head zz-review-ir.spec.ts REVIEW_N=100 REVIEW_PART=A1 $PW
fi; if does 5; then
echo "$(date -u +%H:%M:%S) UTC: V5 budget" | tee -a "$Q"
mkdir -p "$D/outputs/regression"; : > "$D/outputs/regression/v5-budget-a520dda-and-head.txt"
for i in 1 2 3; do
  for which in a520dda head; do
    dir=out-experimental; [ $which = a520dda ] && dir=out-a520
    line=$(env REVIEW_PORT=3320 REVIEW_OUT_DIR=$dir REVIEW_WORKERS=1 REVIEW_PROJECT=composer-experimental REVIEW_ONLY=composer-v5-drawing.spec.ts REVIEW_JSON="$SCR/v5-$which-$i.json" REVIEW_RESULTS="$SCR/results-v5" $PW -g "the budget for long journeys" 2>&1 | grep -E "V5 budget:|passed|failed" | tr '\n' ' ')
    echo "$which $i: $line" >> "$D/outputs/regression/v5-budget-a520dda-and-head.txt"
  done
done
fi
if does 6; then
run repeat confirmations-at-head $T3 REVIEW_PART=C $PW
run repeat confirmation-taps-at-head $T3 REVIEW_PROJECT=composer-experimental REVIEW_PART=CT $PW
fi; if does 7; then
run repeat confirmations-at-main $T3 REVIEW_OUT_DIR=out-base REVIEW_PROJECT=composer-experimental REVIEW_PART=C,CT $PW
run repeat confirmations-at-143e516 $T3 REVIEW_OUT_DIR=out-143 REVIEW_PROJECT=composer-experimental REVIEW_PART=C $PW
run repeat confirmations-at-a520dda $T3 REVIEW_OUT_DIR=out-a520 REVIEW_PROJECT=composer-experimental REVIEW_PART=C $PW
fi; if does 8; then
run repeat double-press-at-head $T3 REVIEW_PART=CX,CXT $PW -g "${CXGREP:-844x390}"
for a in main:out-base 143e516:out-143 a520dda:out-a520; do
  run repeat double-press-at-${a%%:*} $T3 REVIEW_OUT_DIR=${a##*:} REVIEW_PROJECT=composer-experimental REVIEW_PART=CX,CXT $PW -g "${CXGREP:-844x390}"
done
fi; if does 10; then
# Portrait sizes a phone's browser really gives (its own bars take height), a taller phone and a tablet: the one state
# other declarations depend on, Remove… pressed at every third pixel.
for a in head:out-experimental main:out-base 143e516:out-143 a520dda:out-a520; do
  run repeat confirmations-more-sizes-at-${a%%:*} $T3 REVIEW_OUT_DIR=${a##*:} REVIEW_PROJECT=composer-experimental REVIEW_PART=C REVIEW_CSIZES=$MORE REVIEW_CCASES=dependents $PW
done
fi; if does 9; then
run repeat repeated-use-at-head $T3 REVIEW_PART=R REVIEW_N=2 $PW
run repeat presses-later-at-head $T3 REVIEW_PART=D REVIEW_N=1 REVIEW_ONLY_TARGETS=state-later $PW
fi; if does 11; then
# A dragged selection read stage by stage (part TD), at the head (both versions) and at main's artifact.
run repeat drag-selection-at-head $T3 REVIEW_PART=TD REVIEW_N=2 $PW
run repeat drag-selection-at-main $T3 REVIEW_OUT_DIR=out-base REVIEW_PROJECT=composer-experimental REVIEW_PART=TD REVIEW_N=2 $PW
fi
echo "$(date -u +%H:%M:%S) UTC: steps $STEPS done" | tee -a "$Q"
