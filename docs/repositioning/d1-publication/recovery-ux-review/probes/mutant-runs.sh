#!/usr/bin/env bash
# Recovery UX review: the candidate's spec (and, where asked, this review's probe) against each mutant artifact built by mutants.py.
# Usage: mutant-runs.sh <worktree at the head, review files in place> <directory of out-<name> artifacts> <output dir> <scratch dir> <spec|probe> [names...]
set -u
WT=$1; M=$2; OUT=$3; SCR=$4; WHAT=$5; shift 5
cd "$WT"; mkdir -p "$OUT" "$SCR"
names=("$@"); [ ${#names[@]} -eq 0 ] && names=($(cd "$M" && ls -d out-* | sed 's/^out-//'))
for n in "${names[@]}"; do
  rm -rf "apps/composer/out-$n" && cp -r "$M/out-$n" "apps/composer/out-$n"
  label="$WHAT-$n"
  echo "== $label: $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
  if [ "$WHAT" = spec ]; then
    env REVIEW_PORT=3316 REVIEW_OUT_DIR="out-$n" REVIEW_ONLY=composer-recovery-ux.spec.ts REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" npx playwright test -c zz-review.playwright.config.ts --trace off > "$OUT/$label.txt" 2>&1
  else
    env REVIEW_PORT=3316 REVIEW_OUT_DIR="out-$n" REVIEW_ONLY=none REVIEW_EXTRA=zz-review-recovery-ux.spec.ts REVIEW_N=5 REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" npx playwright test -c zz-review.playwright.config.ts --trace off > "$OUT/$label.txt" 2>&1
  fi
  echo "   exit $?; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$OUT/$label.txt" | tr -s ' ' | tr '\n' ';')" | tee -a "$OUT/progress.txt"
  rm -rf "apps/composer/out-$n"
done
echo "done $(date -u +%H:%M:%S) UTC" | tee -a "$OUT/progress.txt"
