#!/usr/bin/env bash
# Second review: probe 8 (rv2-again.mjs) in its several uses, two processes at a time, after probe 9 has ended.
# Builds served on loopback: 4901 the revised head (536efd1), 4902 the head first reviewed (172449a), 4903 the correction as
# first made (00bf1b1: project cards still lift).
set -u
cd "$(dirname "$0")"; O=$1; say() { echo "$(date -u +%H:%M:%SZ) $*" >> "$O/progress-new.txt"; }
while pgrep -f "rv2-put-back.mjs" > /dev/null; do sleep 5; done; say "put-back ended"
run() { # run <dir> <name> <port> <sizes> <modes> <cards> [VAR=value ...]
  local d=$1 n=$2 p=$3 sz=$4 md=$5 cd=$6; shift 6; mkdir -p "$O/$d"
  env "$@" RV_BASE=http://127.0.0.1:$p RV_LABEL=${n%%-*} RV_OBS=$O/$d/$n-observations.jsonl node rv2-again.mjs "$sz" "$md" "$cd" > "$O/$d/$n.txt" 2>&1
}
# 1. The gap above Remove (PDS-D13), with motion as most people have it and with reduced motion asked for.
GAP_AIMS="above:1:0.5,above:2:0.5,above:3:0.5,above:4:0.5,above:5:0.5,above:6:0.5,above:7:0.5,above:3:0.15,above:3:0.85,in:0.5:0.06,c"
GAP_SIZES="390x844,600x960,768x1024,1440x900"
for m in no-preference reduce; do
  ( run gap revised-$m 4901 $GAP_SIZES - 0,1,2 RV_PLACES=mid,bar:30 RV_AIMS=$GAP_AIMS RV_MOTION=$m ) &
  ( run gap 172449a-$m 4902 $GAP_SIZES - 0,1,2 RV_PLACES=mid,bar:30 RV_AIMS=$GAP_AIMS RV_MOTION=$m ) &
  wait
  run gap 00bf1b1-$m 4903 $GAP_SIZES - 0,1,2 RV_PLACES=mid,bar:30 RV_AIMS=$GAP_AIMS RV_MOTION=$m
done; say "gap"
# 2. Another card's question, or a Rename field, open when Remove is first pressed (PDS-RL-10).
OTHER="question:prev,question:next,rename:prev,rename:next"
( run other revised 4901 320x568,390x844,640x360,844x390,1024x768,1440x900 - 1,2,3 RV_OTHER=$OTHER RV_PLACES=bar:21,bar:39,mid,bottom RV_AIMS=c,above:4:0.5 ) &
( run other 172449a 4902 320x568,390x844,640x360,844x390,1024x768,1440x900 - 1,2,3 RV_OTHER=$OTHER RV_PLACES=bar:21,bar:39,mid,bottom RV_AIMS=c,above:4:0.5 ) &
wait; say "other"
# 3. The page at another size: a CSS zoom on the root as the candidate's sweep set it, and a browser's own zoom emulated.
Z_AIMS="c,in:0.1:0.08,in:0.9:0.92,above:2:0.5"; Z_PLACES="bar:3,bar:12,bar:21,bar:30,bar:39,mid,bottom"
( run zoom revised-css-0.5 4901 1024x768,1280x720,1440x900 - 0,1,2,3,4 RV_CSS_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
( run zoom 00bf1b1-css-0.5 4903 1024x768,1280x720,1440x900 - 0,1,2,3,4 RV_CSS_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
wait
( run zoom revised-browser-0.5 4901 1024x768,1280x720,1440x900 - 0,1,2 RV_BROWSER_ZOOM=0.5 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
( run zoom revised-browser-2 4901 1024x768,1280x720,1440x900,1920x1080 - 0,1,2 RV_BROWSER_ZOOM=2 RV_PLACES=$Z_PLACES RV_AIMS=$Z_AIMS ) &
wait; say "zoom"
# 4. The page nudged under the person's hand between the first press and the rest.
for n in 3 12 -12; do
  ( run nudge revised-by-$n 4901 320x568,390x844,640x360,844x390,1024x768,1440x900 - 0,1,2 RV_NUDGE=$n RV_PLACES=bar:15,bar:21,bar:30,bar:39,mid,bottom RV_AIMS=c ) &
  [ $n = 12 ] && wait
done; wait; say "nudge"
