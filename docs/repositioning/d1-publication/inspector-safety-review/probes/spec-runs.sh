#!/usr/bin/env bash
# Inspector Safety acceptance review: one labelled run of any spec through the wrapper configuration.
# Usage: spec-runs.sh <worktree, artifacts placed> <review dir> <scratch dir> <outputs subdirectory> <label> <spec file in e2e/> [VAR=value ...] [-- playwright args]
set -u
WT=$1; D=$2; SCR=$3; sub=$4; label=$5; spec=$6; shift 6
envs=(); while [ $# -gt 0 ] && [ "$1" != "--" ]; do envs+=("$1"); shift; done; [ $# -gt 0 ] && shift
cd "$WT"; mkdir -p "$SCR" "$D/outputs/$sub"
Q=$D/outputs/$sub/progress.txt
echo "$(date -u +%H:%M:%S) UTC: $label [${envs[*]}] $spec sha256 $(sha256sum e2e/$spec | cut -c1-16)" >> "$Q"
rm -f "$D/outputs/$sub/$label-observations.jsonl"
env REVIEW_SCRATCH="$SCR/pw-$label" REVIEW_PORT=3360 REVIEW_WORKERS=2 REVIEW_ONLY=none REVIEW_EXTRA=$spec ACCEPT_OBS="$D/outputs/$sub/$label-observations.jsonl" REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "${envs[@]}" npx playwright test -c zz-review.playwright.config.ts --trace off "$@" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' > "$D/outputs/$sub/$label.txt"
echo "   $(date -u +%H:%M:%S) UTC: $label exit ${PIPESTATUS[0]}; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$D/outputs/$sub/$label.txt" | tr -s ' ' | tr '\n' ';')" >> "$Q"
