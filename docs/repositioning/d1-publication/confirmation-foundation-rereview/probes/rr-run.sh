#!/bin/bash
# rr-run.sh <tag> <font> <project> <match> [env...]: as run.sh, with the re-review's outputs kept apart (rr/probes).
S=/tmp/claude-0/s/833622211653/scratchpad
tag=$1; font=$2; project=$3; match=$4; shift 4
cd $S/wt/candidate
[ "$font" = ci-like ] && export FONTCONFIG_FILE=$S/fc/ci-like.conf
for kv in "$@"; do export "$kv"; done
export RV_FONT=$font RV_NOTES=$S/rr/probes/$tag.jsonl RV_MATCH=$match RV_RESULTS=$S/results/rr-$tag
: ${RV_PORT:=3415}; export RV_PORT
rm -f $RV_NOTES
echo "start $(date -u +%T) tag=$tag font=$font project=$project match=$match $*" > $S/rr/probes/$tag.log.txt
pnpm exec playwright test --config playwright.review.config.ts --project=$project 2>&1 | sed -u -E 's/\x1b\[[0-9;]*m//g' >> $S/rr/probes/$tag.log.txt
echo "exit ${PIPESTATUS[0]} end $(date -u +%T)" >> $S/rr/probes/$tag.log.txt
