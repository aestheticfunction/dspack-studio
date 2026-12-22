#!/usr/bin/env bash
# Interaction-readiness corrections review: this review's additional probe (zz-review-tr.spec.ts).
# 1. at the revised head, both A2UI versions, its expectations on: F1, F2, X1 (with pictures), J1;
# 2. the pointer parts (M1, M2), observed only, at the revised head (both versions), at 143e516's artifact and at the
#    artifact built from main (A2UI 0.9.1);
# 3. F1 and J1 at 143e516's artifact, observed only (A2UI 0.9.1), for comparison;
# 4. the pairwise searches PB and PF at the revised head, its expectations on (A2UI 0.9.1; a first run of every part
#    at both versions together was stopped by this review after 18 minutes, the pairwise searches being slow beside
#    the original probe's: see LIMITATIONS.md).
# Usage: tr-probe-runs.sh <worktree at the revised head; out-143 and out-base in place> <output dir> <scratch dir> [step numbers]
set -u
WT=$1; OUT=$2; SCR=$3; STEPS=${4:-1,2,3,4}
cd "$WT"
mkdir -p "$OUT/shots" "$SCR"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3318 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-tr.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
echo "worktree at $(git rev-parse HEAD); probe sha256 $(sha256sum e2e/zz-review-tr.spec.ts | cut -c1-64); steps $STEPS" | tee -a "$OUT/progress.txt"
case ",$STEPS," in *,1,*) run tr-probe-at-revised-head REVIEW_ASSERT=1 REVIEW_SHOTS="$OUT/shots" REVIEW_PART=F1,F2,X1,J1 $PW;; esac
case ",$STEPS," in *,2,*)
  run tr-pointer-at-revised-head REVIEW_PART=M1,M2 $PW
  run tr-pointer-at-143e516 REVIEW_OUT_DIR=out-143 REVIEW_PROJECT=composer-experimental REVIEW_PART=M1,M2 $PW
  run tr-pointer-at-main REVIEW_OUT_DIR=out-base REVIEW_PROJECT=composer-experimental REVIEW_PART=M1,M2 $PW;; esac
case ",$STEPS," in *,3,*) run tr-probe-at-143e516 REVIEW_OUT_DIR=out-143 REVIEW_PROJECT=composer-experimental REVIEW_PART=F1,J1 $PW;; esac
case ",$STEPS," in *,4,*) run tr-pairs-at-revised-head REVIEW_ASSERT=1 REVIEW_PROJECT=composer-experimental REVIEW_PART=PB,PF $PW;; esac
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
