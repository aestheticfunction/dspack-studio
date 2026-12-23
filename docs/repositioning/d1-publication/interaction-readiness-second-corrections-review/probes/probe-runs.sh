#!/usr/bin/env bash
# Interaction-readiness second corrections review: the ORIGINAL review's probe (zz-review-ir.spec.ts, byte for byte as
# published at fad47fb) at the head's (eebbb07) experimental artifact, through the original zz-review.playwright.config.ts.
# 1. every part but the timing-sensitive A1 and the pairwise search, both A2UI versions, the review's assertions on;
# 2. the pairwise search (Q5), both A2UI versions (the original review ran it at 0.9.1 only).
# Usage: probe-runs.sh <worktree at the head, artifacts built> <output dir> <scratch dir> [steps, default 1,2]
set -u
WT=$1; OUT=$2; SCR=$3; STEPS=${4:-1,2}
cd "$WT"
mkdir -p "$OUT" "$SCR"
run () { # label, then env assignments and playwright arguments
  local label=$1; shift
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3316 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=zz-review-ir.spec.ts REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
echo "worktree at $(git rev-parse HEAD); probe sha256 $(sha256sum e2e/zz-review-ir.spec.ts | cut -c1-64)" | tee -a "$OUT/progress.txt"
case ",$STEPS," in *,1,*) run probe-as-published-at-head REVIEW_ASSERT=1 REVIEW_PART=Q1,Q2,Q3,Q4,R1,R2,R3,A2,A3 $PW;; esac
case ",$STEPS," in *,2,*) run probe-pairs-at-head REVIEW_PART=Q5 $PW;; esac
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
