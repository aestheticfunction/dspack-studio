#!/usr/bin/env bash
# Usage: ci-extract.sh <run_id> <outdir>. Downloads the run's job logs and writes a summary read from them.
set -uo pipefail
RUN=$1; OUT=$2; mkdir -p "$OUT"
R=repos/aestheticfunction/dspack-studio
gh api $R/actions/runs/$RUN --jq '"run \(.id): \(.name), event \(.event), head \(.head_sha), branch \(.head_branch), attempt \(.run_attempt), \(.status) \(.conclusion), \(.created_at) to \(.updated_at)"'
gh api "$R/actions/runs/$RUN/jobs?per_page=50" --jq '.jobs[] | "\(.id)\t\(.name)\t\(.status)\t\(.conclusion)\t\(.started_at)\t\(.completed_at)"' > "$OUT/jobs.tsv"
while IFS=$'\t' read -r id name st co a b; do
  echo "job $name: $st $co ($a to $b)"
  for s in $(gh api $R/actions/jobs/$id --jq '.steps[] | "\(.number)|\(.name)|\(.conclusion)"' | tr ' ' '_'); do echo "    step $s" | tr '_' ' '; done
  if [ "$co" != "skipped" ]; then gh api $R/actions/jobs/$id/logs > "$OUT/run-$RUN-$name.txt" 2>/dev/null || echo "    (log not available)"; fi
done < "$OUT/jobs.tsv"
