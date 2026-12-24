#!/usr/bin/env bash
# Second review: probe 14 at the head (4901), at 172449a (4902) and at 00bf1b1 (4903), with motion and with reduced motion.
set -u
cd "$(dirname "$0")"; O=$1/lifted-first; mkdir -p $O
run() { RV_MOTION=$3 RV_BASE=http://127.0.0.1:$2 RV_LABEL=$1 RV_OBS=$O/$1-$3-observations.jsonl node rv2-lifted-first.mjs - > "$O/$1-$3.txt" 2>&1; }
( run revised 4901 no-preference ) & ( run 172449a 4902 no-preference ) & ( run 00bf1b1 4903 no-preference ) & wait
( run revised 4901 reduce ) & ( run 172449a 4902 reduce ) & wait
echo "$(date -u +%H:%M:%SZ) lifted-first" >> "$1/progress-new.txt"
