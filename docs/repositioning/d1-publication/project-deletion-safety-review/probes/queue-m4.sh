#!/usr/bin/env bash
# After the other control builds: the review's fourth control, built and served, then the trace probe at the head and at it.
set -u
S=$1; shift; cd "$(dirname "$0")"; O=$S/out
for p in "$@"; do while kill -0 $p 2>/dev/null; do sleep 5; done; done
./controls.sh $S/wt $S/art $O/controls m4-focus-given-back-without-scrolling
node rv-serve.mjs $S/art/nc-m4-focus-given-back-without-scrolling 4904 > /dev/null 2>&1 &
sleep 1; mkdir -p $O/after-keep
ONLY="at the left edge/near the top|a quarter across/near the top|in the middle/near the top|at the right edge/near the top|in the middle/mid-height"
for L in head:4901 m4:4904; do
  l=${L%%:*}; p=${L##*:}
  RV_ONLY="$ONLY" RV_BASE=http://127.0.0.1:$p RV_LABEL=$l RV_OBS=$O/after-keep/$l-0-observations.jsonl node rv-pinch-trace.mjs 1024x768m,390x844m 1.8,3 0,1 > $O/after-keep/$l-0.txt 2>&1 &
  RV_ONLY="$ONLY" RV_BASE=http://127.0.0.1:$p RV_LABEL=$l RV_OBS=$O/after-keep/$l-1-observations.jsonl node rv-pinch-trace.mjs 844x390m,1280x720d 1.8,3 0,1 > $O/after-keep/$l-1.txt 2>&1 &
  wait
  echo "$(date -u +%H:%M:%SZ) after-keep $l" >> $O/probe-queue.txt
done
