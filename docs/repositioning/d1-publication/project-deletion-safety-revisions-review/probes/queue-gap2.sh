#!/usr/bin/env bash
# Second review: the gap above Remove's left end, where Duplicate or Export stands 8 px above it (PDS-D13): the places the
# candidate's probe found, pressed by the review's probe. Contacts of 8 and 16 px, taps 0 and 300 ms apart, motion as most
# people have it and reduced, at the three builds. After queue-new.sh has ended.
set -u
cd "$(dirname "$0")"; O=$1; say() { echo "$(date -u +%H:%M:%SZ) $*" >> "$O/progress-new.txt"; }
while pgrep -f "queue-new.sh" > /dev/null; do sleep 5; done
AIMS=$(for d in 1 2 3 4 5 6 7; do for f in 0.0 0.1 0.2; do printf "above:$d:$f,"; done; done | sed 's/,$//')
run() { local n=$1 p=$2 m=$3 g=$4; mkdir -p "$O/gap-left"
  RV_PLACES=mid RV_AIMS=$AIMS RV_MOTION=$m RV_GAP=$g RV_BASE=http://127.0.0.1:$p RV_LABEL=$n RV_OBS=$O/gap-left/$n-$m-$g-observations.jsonl node rv2-again.mjs 600x960,768x1024,1024x768,1440x900 touch8,touch16 0,2,3 > "$O/gap-left/$n-$m-$g.txt" 2>&1; }
for g in 0 300; do
  ( run revised 4901 no-preference $g ) & ( run 172449a 4902 no-preference $g ) & ( run 00bf1b1 4903 no-preference $g ) & wait
done
( run revised 4901 reduce 0 ) & ( run 172449a 4902 reduce 0 ) & ( run 00bf1b1 4903 reduce 0 ) & wait
say "gap-left"
