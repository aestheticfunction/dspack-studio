#!/usr/bin/env bash
# Interaction-readiness second corrections review: the previous review's keyboard probes, unedited, at the head
# (eebbb07). They are driven by Tab alone, so they are run beside other runs of this review.
#   1. zz-review-tr.spec.ts, its expectations on: F1, F2 (the subpixel positions, F-4), X1, J1; both A2UI versions;
#   2. zz-review-tr-short.spec.ts (J2: content shorter than the panel, N-5), observed; both versions;
#   3. the pairwise searches PB and PF, expectations on (A2UI 0.9.1, as in the previous review).
# Usage: geometry-runs.sh <worktree at the head> <output dir> <scratch dir> [step numbers]
set -u
WT=$1; OUT=$2; SCR=$3; STEPS=${4:-1,2,3}
cd "$WT"; mkdir -p "$OUT/shots" "$SCR"
run () { local label=$1 spec=$2; shift 2
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  rm -f "$OUT/$label-observations.jsonl"
  env REVIEW_PORT=3318 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=$spec REVIEW_OBS="$OUT/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "$@" > "$OUT/$label.txt" 2>&1
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
}
PW="npx playwright test -c zz-review.playwright.config.ts --trace off"
echo "worktree at $(git rev-parse HEAD); zz-review-tr.spec.ts sha256 $(sha256sum e2e/zz-review-tr.spec.ts | cut -c1-64); zz-review-tr-short.spec.ts sha256 $(sha256sum e2e/zz-review-tr-short.spec.ts | cut -c1-64); steps $STEPS" | tee -a "$OUT/progress.txt"
case ",$STEPS," in *,1,*) run tr-probe-at-head zz-review-tr.spec.ts REVIEW_ASSERT=1 REVIEW_SHOTS="$OUT/shots" REVIEW_PART=F1,F2,X1,J1 $PW;; esac
case ",$STEPS," in *,2,*) run short-at-head zz-review-tr-short.spec.ts $PW;; esac
case ",$STEPS," in *,3,*) run tr-pairs-at-head zz-review-tr.spec.ts REVIEW_ASSERT=1 REVIEW_PROJECT=composer-experimental REVIEW_PART=PB,PF $PW;; esac
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
