#!/usr/bin/env bash
# The pinch probe in four processes. Usage: run-pinch.sh <label> <port> <out dir> <spreads> <cards> <sizes for process 1> [<sizes for 2> ...]
set -u
cd "$(dirname "$0")"; L=$1; P=$2; O=$3; SP=$4; C=$5; shift 5; mkdir -p "$O"; i=0
for sizes in "$@"; do
  RV_BASE=http://127.0.0.1:$P RV_LABEL=$L RV_OBS=$O/$L-$i-observations.jsonl node rv-pinch.mjs "$sizes" "$SP" "$C" > "$O/$L-$i.txt" 2>&1 &
  i=$((i+1))
done
wait
echo "$L finished $(date -u +%H:%M:%SZ)"
