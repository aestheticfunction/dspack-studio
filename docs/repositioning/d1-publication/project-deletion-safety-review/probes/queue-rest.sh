#!/usr/bin/env bash
# The review's last probe runs. queue-probes.sh was stopped by the reviewer after "twice main" (the reflow probe it had started
# was left running) so that what remained could be run abreast and not one after another. Usage: queue-rest.sh <scratch dir>
set -u
S=$1; cd "$(dirname "$0")"; O=$S/out
say() { echo "$(date -u +%H:%M:%SZ) $*" | tee -a $O/probe-queue.txt; }
say "queue-probes.sh stopped by the reviewer; the rest run abreast by queue-rest.sh"
( ./run-pinch.sh fifth 4903 $O/pinch 1.3,1.8,3 0,1 844x390m,390x844m 768x1024m,1280x720d > /dev/null; say "pinch fifth form" ) &
( ./run-pinch.sh main 4902 $O/pinch 1.8 0,1 390x844m,844x390m 1024x768m,1440x900d > /dev/null; say "pinch main" ) &
A=$!
i=0; pids=""
for sizes in 320x568,1440x900 390x844,1024x768 844x390,2560x1440 540x720,1920x1080; do
  RV_BASE=http://127.0.0.1:4902 RV_LABEL=main RV_OBS=$O/repeat/main-$i-observations.jsonl node rv-repeat.mjs "$sizes" - 0,2 > $O/repeat/main-$i.txt 2>&1 & pids="$pids $!"; i=$((i+1))
done
for p in $pids; do wait $p; done; say "repeat main"
wait; say "all of queue-rest.sh"
