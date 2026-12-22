#!/usr/bin/env bash
# Closure (L-2's, unchanged): collect main CI for the merge (read-only GETs to the GitHub REST API): jobs, steps, check-runs and each job's log.
set -u
R=repos/aestheticfunction/dspack-studio
RUN=${1:?run id}; SHA=${2:?commit}; OUT=${3:?dir}
mkdir -p $OUT
ACC=$(curl -s https://api.cloudflare.com/client/v4/accounts | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"][0]["id"])')
gh api $R/actions/runs/$RUN --jq '"run \(.id) \(.name) event \(.event) head \(.head_sha) attempt \(.run_attempt) \(.status) \(.conclusion) created \(.created_at) updated \(.updated_at)"' > $OUT/run.txt
gh api $R/actions/runs/$RUN/jobs --jq '.jobs[] | [.id, .name, .status, .conclusion, .started_at, .completed_at] | @tsv' > $OUT/jobs.tsv
gh api $R/actions/runs/$RUN/jobs --jq '.jobs[] | "job \(.name): \(.conclusion) (\(.started_at) to \(.completed_at))", (.steps[] | "  step \(.number) \(.name): \(.conclusion)")' > $OUT/steps.txt
gh api "$R/commits/$SHA/check-runs?per_page=100" --jq '.check_runs[] | "\(.name): \(.status) \(.conclusion)"' > $OUT/check-runs.txt
while IFS=$'\t' read -r id name rest; do
  gh api $R/actions/jobs/$id/logs > "$OUT/run-$RUN-$name.txt" 2>/dev/null
  sed -i "s/$ACC/<account>/g" "$OUT/run-$RUN-$name.txt"   # the Cloudflare account id only
done < $OUT/jobs.tsv
wc -l $OUT/*
