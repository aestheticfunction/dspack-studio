#!/usr/bin/env bash
# Inspector Safety acceptance review: what CI says, read from GitHub (GET only). For each workflow run of the pull
# request's branch, and main's run at the base: the commit, the conclusion, each job's conclusion, and from the test
# job's log the unit totals, each browser suite's totals, the failures' first lines and the measured performance ratios.
# Usage: ci-read.sh <scratch dir for logs> <run id>...       (needs gh, authenticated for the repository)
set -u
R=aestheticfunction/dspack-studio; D=$1; shift; mkdir -p "$D"
for run in "$@"; do
  gh api repos/$R/actions/runs/$run --jq '"run \(.id)  \(.event)  \(.head_branch)  head_sha \(.head_sha)  attempt \(.run_attempt)  \(.status)/\(.conclusion)  \(.run_started_at) to \(.updated_at)"'
  gh api "repos/$R/actions/runs/$run/jobs?per_page=100" --jq '.jobs[] | "  job \(.name): \(.conclusion)  \(.started_at) to \(.completed_at)"'
  j=$(gh api "repos/$R/actions/runs/$run/jobs?per_page=100" --jq '.jobs[] | select(.name=="test") | .id')
  [ -s "$D/test-$run.log" ] || gh api repos/$R/actions/jobs/$j/logs > "$D/test-$run.log" 2>/dev/null
  L=$(mktemp); sed 's/\x1b\[[0-9;]*m//g' "$D/test-$run.log" > "$L"
  grep -oE "Merge [0-9a-f]{40} into [0-9a-f]{40}|HEAD is now at [0-9a-f]+ .*" "$L" | head -1 | sed 's/^/  checked out: /'
  echo "  unit: $(grep -E '^\S+ (packages|apps)/\S+ test:\s+Tests ' "$L" | sed -E 's/^[^ ]+ //; s/ test:\s+Tests\s+/ /' | tr -s ' ' | tr '\n' ';')"
  echo "  browser suites, in the workflow's order: $(grep -E '^\S+\s+[0-9]+ (passed|skipped|failed|flaky)' "$L" | sed -E 's/^[^ ]+\s+//' | tr '\n' ';')"
  grep -E '^\S+\s+[0-9]+\) \[' "$L" | sed -E 's/^[^ ]+\s+//' | cut -c1-230 | sort -u | head -8 | sed 's/^/  failed: /'
  [ "$(grep -cE '^\S+\s+[0-9]+\) \[' "$L")" -gt 16 ] && echo "  (more failures than listed: $(grep -E '^\S+\s+[0-9]+\) \[' "$L" | sed -E 's/^[^ ]+\s+//' | sort -u | wc -l) distinct lines)"
  grep -oE 'V5 budget: .*"ratio":\{[^}]*\}' "$L" | grep -oE '"ratio":\{[^}]*\}' | sed 's/^/  performance: /'
  rm -f "$L"; echo
done
