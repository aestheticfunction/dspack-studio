#!/bin/bash
# run.sh <tag> <font: installed|ci-like> <project> <match> [env assignments...]: one review probe run; notes to evidence/probes/<tag>.jsonl
S=/tmp/claude-0/s/833622211653/scratchpad
tag=$1; font=$2; project=$3; match=$4; shift 4
cd $S/wt/candidate
[ "$font" = ci-like ] && export FONTCONFIG_FILE=$S/fc/ci-like.conf
for kv in "$@"; do export "$kv"; done
export RV_FONT=$font RV_NOTES=$S/evidence/probes/$tag.jsonl RV_MATCH=$match RV_RESULTS=$S/results/$tag
: ${RV_PORT:=3415}; export RV_PORT
rm -f $RV_NOTES
echo "start $(date -u +%T) tag=$tag font=$font project=$project match=$match $*" > $S/evidence/probes/$tag.log
pnpm exec playwright test --config playwright.review.config.ts --project=$project >> $S/evidence/probes/$tag.log 2>&1
echo "exit $? end $(date -u +%T)" >> $S/evidence/probes/$tag.log
