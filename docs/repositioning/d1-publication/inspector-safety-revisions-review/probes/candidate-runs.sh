#!/usr/bin/env bash
# Inspector Safety revisions review (the first review's script, unchanged but for this line): the CANDIDATE's own spec (e2e/composer-inspector-safety.spec.ts, as at the head,
# not edited) run against an artifact: the head's, a baseline's (failing first) or a one-change control's.
# Usage: candidate-runs.sh <worktree at the head> <review dir> <scratch dir> <label> <artifact dir name under apps/composer> <project or "both"> [VAR=value ...] [-- playwright args, e.g. -g " S[0-9] "]
set -u
WT=$1; D=$2; SCR=$3; label=$4; out=$5; project=$6; shift 6
envs=(); while [ $# -gt 0 ] && [ "$1" != "--" ]; do envs+=("$1"); shift; done; [ $# -gt 0 ] && shift
[ "$project" = both ] || envs+=("REVIEW_PROJECT=$project")
cd "$WT"; mkdir -p "$SCR" "$D/outputs/candidate-spec"
Q=$D/outputs/candidate-spec/progress.txt
echo "$(date -u +%H:%M:%S) UTC: $label [artifact $out; $project; ${envs[*]:-}; $*] spec sha256 $(sha256sum e2e/composer-inspector-safety.spec.ts | cut -c1-16), in git: $(git status --short e2e/composer-inspector-safety.spec.ts | wc -l) changes" >> "$Q"
env REVIEW_SCRATCH="$SCR/pw-$label" REVIEW_PORT=3380 REVIEW_WORKERS=2 REVIEW_ONLY=composer-inspector-safety.spec.ts REVIEW_OUT_DIR=$out REVIEW_JSON="$SCR/$label.json" REVIEW_RESULTS="$SCR/results-$label" "${envs[@]}" npx playwright test -c zz-review.playwright.config.ts --trace off "$@" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' > "$SCR/$label.txt"
code=${PIPESTATUS[0]}
python3 "$D/probes/summarise-candidate.py" "$SCR/$label.json" > "$D/outputs/candidate-spec/$label.txt" 2>&1
echo "   $(date -u +%H:%M:%S) UTC: $label exit $code; $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$SCR/$label.txt" | tr -s ' ' | tr '\n' ';')" >> "$Q"
