#!/usr/bin/env bash
# four.sh <artifact> <tag> <port> <spec> [-g grep]: one specification under both font settings and both A2UI versions, side by side
S=/tmp/claude-0/s/651311929823/scratchpad; A=$1; T=$2; P=$3; SP=$4; shift 4; V=composer-experimental-a2ui-1.0; N=${N:-1}
( FONTCONFIG_FILE=$S/fc/few.conf IS_OBS=$S/fix/$T-ci-091.jsonl $S/tools/spec.sh $A $P $T-ci-091 $N $SP "$@" ) &
( IS_OBS=$S/fix/$T-local-091.jsonl $S/tools/spec.sh $A $((P+10)) $T-local-091 $N $SP "$@" ) &
( FONTCONFIG_FILE=$S/fc/few.conf PROJECT=$V IS_OBS=$S/fix/$T-ci-10.jsonl $S/tools/spec.sh $A $((P+20)) $T-ci-10 $N $SP "$@" ) &
( PROJECT=$V IS_OBS=$S/fix/$T-local-10.jsonl $S/tools/spec.sh $A $((P+30)) $T-local-10 $N $SP "$@" ) &
wait; echo "done $(date -u +%T)"
