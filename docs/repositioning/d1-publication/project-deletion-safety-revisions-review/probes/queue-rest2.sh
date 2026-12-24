#!/usr/bin/env bash
# Second review: what was left of queue-new.sh, queue-gap2.sh and queue-zoom-other.sh, in a new order and trimmed, after the
# first run with something else open showed a later press reaching Duplicate at the head. Those three queues were stopped by
# the reviewer while they waited (queue-new.sh after it had started its two "other" runs, which were left to end).
#   4901 the revised head (536efd1); 4902 the head first reviewed (172449a); 4903 the correction as first made (00bf1b1)
set -u
cd "$(dirname "$0")"; O=$1; say() { echo "$(date -u +%H:%M:%SZ) $*" >> "$O/progress-new.txt"; }
run() { # run <dir> <name> <port> <sizes> <modes> <cards> [VAR=value ...]
  local d=$1 n=$2 p=$3 sz=$4 md=$5 cd=$6; shift 6; mkdir -p "$O/$d"
  env "$@" RV_BASE=http://127.0.0.1:$p RV_LABEL=${n%%-*} RV_OBS=$O/$d/$n-observations.jsonl node rv2-again.mjs "$sz" "$md" "$cd" > "$O/$d/$n.txt" 2>&1
}
while pgrep -f "rv2-again.mjs" > /dev/null; do sleep 5; done; say "other, and other2 revised"
# 1. (The head's half of this was started at once by queue-other2-now.sh, ahead of the rest.)
# (The same run at 172449a was dropped to save time: the first run, outputs/other/, has both builds.)
# 2. The gap above Remove's left end, where Duplicate or Export stands 8 px above it (PDS-D13): contacts of 8 and 16 px.
AIMS=$(for d in 1 2 3 4 5 6 7; do for f in 0.0 0.1 0.2; do printf "above:$d:$f,"; done; done | sed 's/,$//')
gl() { run gap-left $1-$3 $2 768x1024,1024x768 touch8,touch16 0,2,3 RV_PLACES=mid RV_AIMS=$AIMS RV_MOTION=$3; }
( gl revised 4901 no-preference ) & ( gl 172449a 4902 no-preference ) & wait
gl 00bf1b1 4903 no-preference; say "gap-left"
# 3. The page at another size: a CSS zoom on the root as the candidate's sweep set it, and a browser's own zoom emulated.
Z_AIMS="c,in:0.1:0.08,above:2:0.5"; Z_PLACES="bar:12,bar:30,mid,bottom"
( run zoom revised-css-0.5 4901 1024x768,1280x720 mouse,touch16 0,1,2,3,4 RV_CSS_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
( run zoom 00bf1b1-css-0.5 4903 1024x768,1280x720 mouse,touch16 0,1,2,3,4 RV_CSS_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
wait; say "zoom"
OTHER="question:prev,rename:prev"
( run zoom revised-css-0.5-other-open 4901 1024x768,1280x720 mouse,touch16 1,2,3 RV_CSS_ZOOM=0.5 RV_OTHER=$OTHER RV_PLACES=bar:30,mid,bottom RV_AIMS=c ) &
( run zoom revised-browser-0.5 4901 1024x768,1280x720 mouse,touch16 0,1,2 RV_BROWSER_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
wait; say "zoom with something else open, and a browser's zoom"
# 4. The page moved under the person's hand between the first press and the rest.
( run nudge revised-by-12 4901 320x568,844x390,1024x768 - 0,1,2 RV_NUDGE=12 RV_PLACES=bar:21,bar:39,mid,bottom RV_AIMS=c ) &
( run nudge revised-by--12 4901 320x568,844x390,1024x768 - 0,1,2 RV_NUDGE=-12 RV_PLACES=bar:21,bar:39,mid,bottom RV_AIMS=c ) &
wait; say "nudge"
