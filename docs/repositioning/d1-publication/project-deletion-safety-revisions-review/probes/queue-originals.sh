#!/usr/bin/env bash
# Second review: the first review's probes, unedited, against the revised head's default artifact (port 4901), one after
# another so that no more than four browser processes of these run at once. Each line of progress is written when its run ends.
set -u
cd "$(dirname "$0")"; O=$1; say() { echo "$(date -u +%H:%M:%SZ) $*" >> "$O/progress.txt"; }
while pgrep -f "rv-under-bar.mjs" > /dev/null; do sleep 5; done; say "under-bar revised"
./run-pinch.sh revised 4901 $O/pinch 1.3,1.8,3 - 320x568m,844x390m,1280x720d 390x844m,915x412m 412x915m,768x1024m 1024x768m,1440x900d > /dev/null; say "pinch revised"
./run-repeat.sh revised 4901 $O/repeat > /dev/null; say "repeat revised"
./run-twice.sh revised 4901 $O/twice > /dev/null; say "twice revised"
mkdir -p $O/deliberate $O/reflow
RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=$O/deliberate/revised-observations.jsonl RV_SEMANTICS=$O/deliberate/revised-stored-after-removal.json node rv-deliberate.mjs - > $O/deliberate/revised.txt 2>&1; say "deliberate revised"
RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=$O/reflow/revised-observations.jsonl node rv-reflow.mjs - - > $O/reflow/revised.txt 2>&1; say "reflow revised"
ONLY="at the left edge/near the top|a quarter across/near the top|in the middle/near the top|at the right edge/near the top|in the middle/mid-height"
RV_ONLY="$ONLY" RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=$O/after-keep/revised-0-observations.jsonl node rv-pinch-trace.mjs 1024x768m,390x844m 1.8,3 0,1 > $O/after-keep/revised-0.txt 2>&1 &
RV_ONLY="$ONLY" RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=$O/after-keep/revised-1-observations.jsonl node rv-pinch-trace.mjs 844x390m,1280x720d 1.8,3 0,1 > $O/after-keep/revised-1.txt 2>&1 &
wait; say "after-keep revised"
