#!/usr/bin/env bash
# Second review: probe 12 at the head, then at 172449a and at main (ports 4901, 4902, 4905).
set -u
cd "$(dirname "$0")"; O=$1/rename-open; mkdir -p $O
run() { RV_BASE=http://127.0.0.1:$2 RV_LABEL=$1 RV_OBS=$O/$1-$3-observations.jsonl node rv2-rename-open.mjs "$4" - - > "$O/$1-$3.txt" 2>&1; }
( run revised 4901 a 320x568,768x1024 ) & ( run revised 4901 b 390x844 ) & wait
echo "$(date -u +%H:%M:%SZ) rename-open revised" >> "$1/progress-new.txt"
( run 172449a 4902 a 320x568,390x844,768x1024 ) & ( run main 4905 a 320x568,390x844,768x1024 ) & wait
echo "$(date -u +%H:%M:%SZ) rename-open 172449a and main" >> "$1/progress-new.txt"
