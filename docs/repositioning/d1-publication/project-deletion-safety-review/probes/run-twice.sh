#!/usr/bin/env bash
# The probe of the removing button pressed again and again, over every size, in four processes.
# Usage: run-twice.sh <label> <port> <out dir>
set -u
cd "$(dirname "$0")"; L=$1; P=$2; O=$3; mkdir -p "$O"
SH=("280x653,390x844,640x360,1024x768,2560x1440,544x700" "320x568,412x915,768x1024,1280x720,500x800,3840x2160" "360x640,540x720,844x390,1440x900,915x412" "375x548,600x960,1024x480,1920x1080,1366x768")
for i in 0 1 2 3; do
  RV_BASE=http://127.0.0.1:$P RV_LABEL=$L RV_OBS=$O/$L-$i-observations.jsonl node rv-twice.mjs "${SH[$i]}" - > "$O/$L-$i.txt" 2>&1 &
done
wait
echo "$L finished $(date -u +%H:%M:%SZ)"
