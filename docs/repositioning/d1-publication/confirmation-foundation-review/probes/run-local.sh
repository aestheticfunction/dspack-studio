#!/bin/bash
# run-local.sh <tag> <project rv-local-091|rv-local-10> <match> [env assignments...]: one run against the LOCAL-ONLY artifact, served by the repository's local runner
S=/tmp/claude-0/s/833622211653/scratchpad
tag=$1; project=$2; match=$3; shift 3
cd $S/wt/candidate
for kv in "$@"; do export "$kv"; done
export RV_FONT=installed RV_OUT=out-local RV_NOTES=$S/evidence/probes/$tag.jsonl RV_MATCH=$match RV_RESULTS=$S/results/$tag
rm -f $RV_NOTES
echo "start $(date -u +%T) tag=$tag project=$project match=$match $*" > $S/evidence/probes/$tag.log
pnpm exec playwright test --config playwright.review-local.config.ts --project=$project 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' >> $S/evidence/probes/$tag.log
echo "exit ${PIPESTATUS[0]} end $(date -u +%T)" >> $S/evidence/probes/$tag.log
