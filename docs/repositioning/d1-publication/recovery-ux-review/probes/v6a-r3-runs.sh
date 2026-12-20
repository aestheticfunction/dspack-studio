#!/usr/bin/env bash
# Recovery UX review: the one test that failed in my run of the complete experimental suite at the head
# (composer-v6a.spec.ts, "R3: Edit's scroll region is named for its screen"), repeated by itself and then with the
# whole of its spec file under the suite's two workers, at the head's artifact and at the artifact built from main.
# The spec file, the configuration but for the recovery spec's name, and every source file the test reaches but
# projects-home.tsx and words.ts are the same at both commits.
# Usage: v6a-r3-runs.sh <worktree at the head with out-experimental and out-base, wrapper in place> <output dir> <scratch dir>
set -u
WT=$1; OUT=$2; SCR=$3
cd "$WT"; mkdir -p "$OUT" "$SCR"
run() { # label, artifact dir, repeat, grep or ""
  local label=$1 dir=$2 n=$3 g=$4
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  if [ -n "$g" ]; then
    env REVIEW_PORT=3319 REVIEW_OUT_DIR="$dir" REVIEW_ONLY=composer-v6a.spec.ts REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" npx playwright test -c zz-review.playwright.config.ts --trace off --repeat-each="$n" -g "$g" > "$OUT/$label.txt" 2>&1
  else
    env REVIEW_PORT=3319 REVIEW_OUT_DIR="$dir" REVIEW_ONLY=composer-v6a.spec.ts REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" npx playwright test -c zz-review.playwright.config.ts --trace off --repeat-each="$n" > "$OUT/$label.txt" 2>&1
  fi
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';') done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
}
run v6a-r3-x60-at-head out-experimental 60 "R3: Edit's scroll region is named for its screen"
run v6a-r3-x60-at-base-artifact out-base 60 "R3: Edit's scroll region is named for its screen"
run v6a-whole-spec-x3-at-head out-experimental 3 ""
run v6a-whole-spec-x3-at-base-artifact out-base 3 ""
