#!/usr/bin/env bash
# The order in which the review's remaining probe runs were made, one after another. Usage: queue-probes.sh <scratch dir> <pids to wait for...>
set -u
S=$1; shift; cd "$(dirname "$0")"; O=$S/out
for p in "$@"; do while kill -0 $p 2>/dev/null; do sleep 5; done; done
say() { echo "$(date -u +%H:%M:%SZ) $*" | tee -a $O/probe-queue.txt; }
say "pinch at the head finished"
./run-twice.sh head 4901 $O/twice; say "twice head"
./run-twice.sh main 4902 $O/twice; say "twice main"
mkdir -p $O/deliberate
RV_BASE=http://127.0.0.1:4901 RV_LABEL=head RV_OBS=$O/deliberate/head-observations.jsonl RV_SEMANTICS=$O/deliberate/head-stored-after-removal.json node rv-deliberate.mjs - > $O/deliberate/head.txt 2>&1 &
RV_BASE=http://127.0.0.1:4902 RV_LABEL=main RV_OBS=$O/deliberate/main-observations.jsonl RV_SEMANTICS=$O/deliberate/main-stored-after-removal.json node rv-deliberate.mjs - semantics > $O/deliberate/main.txt 2>&1 &
mkdir -p $O/reflow
RV_BASE=http://127.0.0.1:4901 RV_LABEL=head RV_OBS=$O/reflow/head-observations.jsonl node rv-reflow.mjs - - > $O/reflow/head.txt 2>&1 &
wait; say "deliberate head, semantics main, reflow head"
./run-pinch.sh fifth 4903 $O/pinch 1.3,1.8,3 0,1 844x390m 390x844m 768x1024m 1280x720d; say "pinch fifth form"
./run-pinch.sh main 4902 $O/pinch 1.8 0,1 390x844m 844x390m 1024x768m 1440x900d; say "pinch main"
mkdir -p $O/repeat; i=0
for sizes in 320x568,1440x900 390x844,1024x768 844x390,2560x1440 540x720,1920x1080; do
  RV_BASE=http://127.0.0.1:4902 RV_LABEL=main RV_OBS=$O/repeat/main-$i-observations.jsonl node rv-repeat.mjs "$sizes" - 0,2 > $O/repeat/main-$i.txt 2>&1 & i=$((i+1))
done; wait; say "repeat main"
