#!/usr/bin/env bash
# Second review: the head's half of the targeted run with something else open (PDS-RL-10), started at once and beside the
# runs in hand, because the verdict turns on it. Remove pressed across its height and in the gap above it; the last card
# included; a Rename field on the card itself as well as on its neighbours.
set -u
cd "$(dirname "$0")"; O=$1; mkdir -p $O/other2
O2="question:prev,question:next,rename:prev,rename:same"; A2="in:0.5:0.1,c,in:0.5:0.9,above:2:0.5,above:4:0.5"
run() { local n=$1 sz=$2; RV_OTHER=$O2 RV_PLACES=bottom,mid RV_AIMS=$A2 RV_BASE=http://127.0.0.1:4901 RV_LABEL=revised RV_OBS=$O/other2/$n-observations.jsonl node rv2-again.mjs "$sz" - 2,3,4 > "$O/other2/$n.txt" 2>&1; }
( run revised-a 320x568,640x360,768x1024 ) & ( run revised-b 390x844,844x390,1024x768 ) & wait
echo "$(date -u +%H:%M:%SZ) other2 revised" >> "$O/progress-new.txt"
