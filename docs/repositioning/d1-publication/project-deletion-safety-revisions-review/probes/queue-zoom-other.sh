#!/usr/bin/env bash
# Second review: the two things the record leaves open together: a CSS zoom of 0.5 on the root (the candidate's sweep's
# "page at 50%") with another card's question or a Rename field open when Remove is first pressed. And the same at a
# browser's own zoom of 50%, emulated. After queue-gap2.sh has ended.
set -u
cd "$(dirname "$0")"; O=$1; mkdir -p $O/zoom
while pgrep -f "queue-gap2.sh|queue-new.sh" > /dev/null; do sleep 5; done
OTHER="question:prev,question:next,rename:prev,rename:next"
run() { local n=$1 p=$2; shift 2
  env "$@" RV_OTHER=$OTHER RV_PLACES=bar:12,bar:30,mid,bottom RV_AIMS=c RV_BASE=http://127.0.0.1:$p RV_LABEL=$n RV_OBS=$O/zoom/$n-observations.jsonl node rv2-again.mjs 1024x768,1280x720 mouse,touch16 1,2,3 > "$O/zoom/$n.txt" 2>&1; }
( run revised-css-0.5-other-open 4901 RV_CSS_ZOOM=0.5 ) & ( run 172449a-css-0.5-other-open 4902 RV_CSS_ZOOM=0.5 ) & wait
( run revised-browser-0.5-other-open 4901 RV_BROWSER_ZOOM=0.5 ) & ( run revised-size-1-other-open 4901 ) & wait
echo "$(date -u +%H:%M:%SZ) zoom with something else open" >> "$O/progress-new.txt"
