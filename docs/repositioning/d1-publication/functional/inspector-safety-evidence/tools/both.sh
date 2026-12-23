#!/bin/bash
# both.sh <artifact> <label> <out dir> <spec> [playwright args]: one spec against one artifact, the two A2UI projects side
# by side (two workers each; four processors), each log and its observations kept.
S=/tmp/claude-0/s/425343739498/scratchpad; A=$1; L=$2; O=$3; X=$4; shift 4; mkdir -p "$O"; P=${BASE:-3410}
for V in "composer-experimental 0.9.1" "composer-experimental-a2ui-1.0 1.0"; do set -- "$@"; read -r PR VV <<<"$V"
  rm -f "$O/$L-$VV.jsonl"
  ( IS_OBS="$O/$L-$VV.jsonl" IR_OBS="$O/$L-$VV.jsonl" $S/tools/pw.sh $A $P $PR ${W:-2} $X "$@" > "$O/$L-$VV.txt" 2>&1; echo "$L $VV: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$O/$L-$VV.txt" | tr -s ' ' | tr '\n' ' ')" ) &
  P=$((P+1)); done; wait
