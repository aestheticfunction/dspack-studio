#!/usr/bin/env bash
# Inspector Safety acceptance review: the ORIGINAL independent review's probes, byte for byte as preserved in
# ../interaction-readiness-second-corrections-review/probes/, at the head's experimental artifact and at main's.
#   F-5 (zz-review-tr3.spec.ts): Remove… pressed once at every place against the bar (part C, mouse; CT, taps), and the
#   double press for real (CX, CXT).
#     1  C at the head, the probe's eight sizes, both A2UI versions
#     2  CT at the head, 0.9.1
#     3  C and CT at main, 0.9.1, at 844x390, 640x360 and 360x640 (the review's table has main at every size)
#     4  C at the head, 0.9.1, the state others depend on, every 3 px, at eight further sizes
#     5  CX and CXT (the double press) at the head, both versions, and at main
#   IR-RL-5 (zz-review-ir.spec.ts): the walk Q1 and the confirmations Q2 with the review's assertions on; the pairs Q5.
#     6  Q1 and Q2 at the head, both versions      7  Q1 and Q2 at main, 0.9.1      8  Q5 at the head, 0.9.1
# Usage: original-probe-runs.sh <worktree at the head, artifacts placed> <review dir> <scratch dir> <steps, e.g. 1,2>
set -u
WT=$1; D=$2; SCR=$3; STEPS=$4
does () { case ",$STEPS," in *,$1,*) return 0;; esac; return 1; }
cd "$WT"; mkdir -p "$SCR" "$D/outputs/original-probe"
Q=$D/outputs/original-probe/progress.txt
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
run () { local label=$1 spec=$2; shift 2
  echo "$(date -u +%H:%M:%S) UTC: $label" | tee -a "$Q"
  rm -f "$D/outputs/original-probe/$label-observations.jsonl"
  env REVIEW_SCRATCH="$SCR/pw" REVIEW_PORT=${ORIG_PORT:-3320} REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=$spec REVIEW_OBS="$D/outputs/original-probe/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' > "$D/outputs/original-probe/$label.txt"
  echo "   exit ${PIPESTATUS[0]}; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$D/outputs/original-probe/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$Q"
}
T3=zz-review-tr3.spec.ts; IR=zz-review-ir.spec.ts; E=composer-experimental
echo "steps $STEPS; worktree at $(git rev-parse HEAD); $T3 sha256 $(sha256sum e2e/$T3 | cut -c1-64); $IR sha256 $(sha256sum e2e/$IR | cut -c1-64)" | tee -a "$Q"
MORE=390x664,375x667,375x548,412x732,360x740,360x800,414x896,820x1180
CX="844x390|360x640"
does 1 && run f5-confirmations-at-head $T3 REVIEW_PART=C $PW
does 2 && run f5-confirmation-taps-at-head $T3 REVIEW_PROJECT=$E REVIEW_PART=CT $PW
does 3 && run f5-confirmations-at-main $T3 REVIEW_OUT_DIR=out-base REVIEW_PROJECT=$E REVIEW_PART=C,CT REVIEW_CSIZES=844x390,640x360,360x640 $PW
does 4 && run f5-confirmations-more-sizes-at-head $T3 REVIEW_PROJECT=$E REVIEW_PART=C REVIEW_CSIZES=$MORE REVIEW_CCASES=dependents $PW
does 5 && run f5-double-press-at-head $T3 REVIEW_PART=CX,CXT $PW -g "$CX"
does 5 && run f5-double-press-at-main $T3 REVIEW_OUT_DIR=out-base REVIEW_PROJECT=$E REVIEW_PART=CX,CXT $PW -g "$CX"
does 6 && run rl5-walk-at-head $IR REVIEW_ASSERT=1 REVIEW_PART=Q1,Q2 $PW
does 7 && run rl5-walk-at-main $IR REVIEW_OUT_DIR=out-base REVIEW_PROJECT=$E REVIEW_ASSERT=1 REVIEW_PART=Q1,Q2 $PW
does 8 && run rl5-pairs-at-head $IR REVIEW_PROJECT=$E REVIEW_PART=Q5 $PW
echo "$(date -u +%H:%M:%S) UTC: steps $STEPS done" | tee -a "$Q"
